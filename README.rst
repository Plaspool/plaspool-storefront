===================
Plaspool Storefront
===================

The public-facing website for Plaspool — Nigerian-made PLA filament for 3D
printing. Built on Next.js 15 (App Router). Deployment target is Cloudflare
Workers via OpenNext (see *Deployment* below). Blog content is read from a
REST API; there is no local content source and no build-time WordPress
dependency.

.. contents:: Contents
   :local:
   :depth: 1


Quick start
===========

.. code-block:: bash

   npm install
   npm run dev

The site is served at http://localhost:3000. The development server runs
with Turbopack.


Workspace layout
=================

This is an npm workspace monorepo with a single lockfile at the repo root:

.. code-block:: text

   apps/storefront/   Host Next.js app — routes, layouts, API handlers
   packages/blog/      Blog data client and page components
   packages/ui/         Shared UI primitives
   packages/brand/      Brand assets and design tokens
   packages/web/        Shared web utilities

Page components generally live in the packages; routes under
``apps/storefront/app`` are thin re-exports of those package components.

To run a single package's own dev/build/lint (where defined), use npm's
workspace flag, e.g.:

.. code-block:: bash

   npm run dev -w @plaspool/blog


Content source
===============

Blog content comes from a REST API. All access goes through
``packages/blog/src/data/``; the base URL is hardcoded in
``packages/blog/src/data/config.ts`` — there is no environment variable for
it. Post bodies are ProseMirror JSON, rendered through an allow-list
component (``packages/blog/src/components/doc-renderer.tsx``), never raw
HTML. Listing pagination is cursor-based, with no page numbers or total
count. Caching is ISR only — 300 seconds on lists, 3600 seconds on post
detail — and there is no revalidation webhook.


Routes
======

=====================  ==========================================================
Path                   Purpose
=====================  ==========================================================
``/``                  Landing page
``/shop``              Product catalogue
``/posts``             Editorial index
``/posts/[slug]``      Article
``/posts/categories``  Category archives
``/posts/tags``        Tag archives
``/shipping``          Shipping information
``/contact``           Contact form
=====================  ==========================================================

API routes
----------

===========================  ================================================
Endpoint                     Purpose
===========================  ================================================
``/api/sendmail``            Contact form delivery, via Resend over HTTP
===========================  ================================================


Configuration
=============

The app has three runtime secrets, set in Cloudflare (not in a file):

============================  ===============================================
Variable                      Purpose
============================  ===============================================
``RESEND_API_KEY``            Contact form delivery via Resend. No fallback:
                              a missing key makes ``/api/sendmail`` fail.
``CLERK_SECRET_KEY``          Clerk's server-side key. Defaults to an empty
                              string, so ``/api/bridge`` answers a named 501
                              rather than crashing.
``SHOP_AUTH_BRIDGE_SECRET``   Signs the admin-to-storefront auth bridge. Falls
                              back to the hard-coded ``BRIDGE`` in
                              ``lib/utils/service-keys``, and must be
                              byte-identical to the admin Worker's copy.
============================  ===============================================

``NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`` is not one of them, and cannot be: Turbopack
inlines ``NEXT_PUBLIC_*`` values into the bundle at build time, so a
``wrangler secret put`` of that name creates a runtime variable that no client
code is able to read. It is passed to the build, not to the Worker.

Site metadata (name, description, canonical domain) and primary navigation
are defined in config files under ``apps/storefront`` / the relevant package.


Technology
==========

===================  =========================================================
Layer                Stack
===================  =========================================================
Framework            Next.js 15 (App Router), React 19
Language             TypeScript
Styling              Tailwind CSS, tailwindcss-animate
Components           Radix UI primitives, shadcn/ui conventions
Forms                React Hook Form with Zod resolvers
Content source       REST API (blog admin)
Mail                 Resend, over HTTP
Analytics            Vercel Analytics
Consent              vanilla-cookieconsent
Deployment           Cloudflare Workers, via OpenNext
===================  =========================================================


Development
===========

====================================  ==============================================
Command                               Effect
====================================  ==============================================
``npm run dev``                       Development server with Turbopack
``npm run build``                     Production build of the storefront
``npm run lint``                      Lint the app and the packages
``npm run typecheck``                 ``tsc --noEmit`` over every project
``npm test``                          Run the test suite once (Vitest)
``npm run test:watch``                Re-run affected tests as files change
====================================  ==============================================


Tests
-----

Vitest, configured once at the root in ``vitest.config.mts`` — one runner for
the app and every package, for the same reason ``eslint.config.mjs`` is one
flat config. Tests live beside the code they cover as ``*.test.ts`` /
``*.test.tsx``.

Narrow a run by path rather than by workspace::

   npm test -- packages/shop
   npm test -- packages/blog/src/data/client.test.ts

The suite is deliberately small and aimed at logic where a bug is silent and
expensive: money arithmetic and the two minor-unit conventions
(``packages/shop/src/data``), the listing's URL filter contract
(``packages/shop/src/listing``), the blog API client's retry and error mapping
(``packages/blog/src/data``), the ProseMirror renderer's node and href
allow-list (``packages/blog/src/components``) and the JSON-LD escaping
(``packages/ui/src``). It runs in Node with no jsdom; the one component test
renders through ``react-dom/server``, which is how those components actually
run.


Deployment
==========

Target deployment is Cloudflare Workers via OpenNext. Config lives in
``apps/storefront/wrangler.jsonc`` and
``apps/storefront/open-next.config.ts``; the root ``package.json`` defines
``npm run preview`` and ``npm run deploy``, which delegate to
``apps/storefront``'s own scripts
(``opennextjs-cloudflare build && opennextjs-cloudflare {preview,deploy}``).

No Cloudflare bindings are configured — ``deploy`` does not require
provisioning any KV/R2/D1 resources first. ISR (see *Caching* above)
therefore does not persist across Worker instances; an R2-backed incremental
cache can be added later if that is needed.

``npm run deploy`` authenticates to and publishes on the account's Cloudflare
account. Two workflows now do it on every merge, from ``.github/workflows/``:
``deploy-staging.yml`` builds ``develop`` and deploys the ``dev`` environment to
``dev.plaspool.com``, and ``deploy-production.yml`` builds ``master`` and deploys
the top-level Worker behind ``plaspool.com``. They authenticate with the
``CLOUDFLARE_API_TOKEN`` and ``CLOUDFLARE_ACCOUNT_ID`` held in the matching
GitHub Environment, so no ``wrangler login`` session is involved -- which is also
why the old "a human, never an agent" rule no longer applies here: the thing that
made a hand-run deploy risky was an operator's OAuth session pointing at an
unaccounted account, and CI removes it.

Running it by hand still works, but it publishes the *working tree* rather than a
branch (see the docblock in ``scripts/deploy-dev.mjs``), so treat it as an
exception. Before a manual deploy: ``wrangler login``, then set the mail secret
from ``apps/storefront``: ``npx wrangler secret put RESEND_API_KEY``. The CI path
pushes the same values through ``sync-secrets.yml`` instead.

``npm run preview`` builds and serves the app locally against the Workers
runtime (via ``wrangler``/``miniflare``) and does not publish anything.


Attribution
===========

Originally scaffolded from the `next-wp <https://github.com/9d8dev/next-wp>`_
template, Copyright (c) 2024 9d8, used under the MIT License. The WordPress
data layer from that template has since been fully replaced by a REST API
client. The original license text is retained in ``LICENSE``.
