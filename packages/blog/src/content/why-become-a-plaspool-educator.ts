import { b, h2, image, li, link, list, p, post, quote, steps, table } from "./write";

export const whyBecomeAnEducator = /* @__PURE__ */ post({
  slug: "why-become-a-plaspool-educator",
  title: "Teach With 3D Printing? Here’s Why You Should Become a PlaSpool Educator",
  subtitle: "15% off every order for teachers, tutors and club leaders. Here’s what you get and how to apply.",
  excerpt:
    "If you teach 3D printing, STEM, design or robotics, you can get 15% off every PlaSpool order. See who can apply, what you get, and some projects to try with your class.",
  tags: ["Educators", "3D Printing in Schools", "STEM Education", "3D Printing in Nigeria"],
  author: "PlaSpool",
  publishedAt: "2026-12-26T09:00:00+01:00",
  cover: {
    url: "/media/educators/watching-a-print.webp",
    alt: "Three students watching a 3D printer finish a red part",
    width: 1600,
    height: 1067,
  },
  body: [
    p("Anyone who has run a 3D printer in front of a class knows the moment. The first layer goes down, somebody leans in, and suddenly nobody is looking at their phone."),
    p("Then the roll runs out."),
    p("Filament is the part of teaching with a 3D printer that never stops costing money. One class of 25 can get through a roll faster than you’d expect, and it’s often the teacher who pays for the next one. We started our educator programme to make that easier."),

    h2("What you get"),
    p("Once we approve you, you get ", b("15% off every order"), ". It comes off by itself at checkout, so there is no code to remember or type."),
    table(
      ["What", "How it works"],
      [
        ["Your discount", "15% off the price of your items"],
        ["How often", "Every order, not just the first one"],
        ["When it ends", "No end date"],
        ["Cost to join", "Free"],
      ],
    ),
    p("In real money: if your items come to ₦100,000, you pay ₦85,000. Delivery is added on top as usual."),
    image("/media/educators/class-around-a-printer.webp", "Students working on a project beside a 3D printer loaded with black filament", "More filament means more students get to print something of their own."),

    h2("Who can apply"),
    p("You don’t need to work in a big school, and you don’t need a certificate in 3D printing. If you teach people, we’d like to hear from you:"),
    list(
      li(b("School teachers"), " in primary, secondary or technical schools"),
      li(b("Lecturers and instructors"), " in universities and polytechnics"),
      li(b("Club and makerspace leaders"), " running robotics, coding or STEM groups"),
      li(b("Private tutors"), " and people who run weekend or holiday classes"),
      li(b("Online teachers"), " who make lessons and tutorials"),
    ),
    image("/media/educators/teacher-at-the-board.webp", "A teacher explaining a plant cell drawn on a whiteboard to her students", "A cell on the board is good. A cell they can hold is better."),

    h2("Five things to print with your class"),
    p("You don’t need a special course to start. Pick something you’re already teaching and print it."),
    steps(
      li(b("A plant cell or a heart. "), "Print it in sections so students can take it apart and put it back together."),
      li(b("Gears that turn. "), "Two gears of different sizes explain ratios faster than a page of notes."),
      li(b("Bridges to break. "), "Every group designs one, prints it, then hangs weights on it until it fails. They will remember which shape won."),
      li(b("A map you can feel. "), "Hills, rivers and valleys make more sense under your fingers."),
      li(b("Something the school needs. "), "A door label, a cable clip, a missing knob. Let students measure it, design it and fix it."),
    ),
    image("/media/educators/printed-parts.webp", "Small orange parts sitting on a 3D printer’s build plate", "Small parts like these print quickly, so a whole group can get a turn in one lesson."),
    p("New to all this? ", link("PLA filament", "/posts/what-is-pla-filament-a-beginners-guide-to-3d-printing"), " is the easiest place to start. It’s simple to print, which helps when 25 people are waiting for a turn."),

    h2("How to apply"),
    p("It takes about two minutes."),
    steps(
      li("Go to the ", link("educator page", "/educators"), " and sign in, or create a free account."),
      li("Tell us the name of your school, club or class. If you have a page, post or video about your classes, add the link. It helps us say yes faster."),
      li("We read every application ourselves. Come back to the same page any time to see your answer."),
      li("Once you’re approved, shop as normal with that same account. Your 15% comes off at checkout."),
    ),
    image("/media/educators/building-with-a-printer.webp", "A young man assembling electronics at a desk with a 3D printer behind him", "The student who prints a clip today could be building the machine tomorrow."),

    h2("Why we’re doing this"),
    p("PlaSpool makes filament here in Nigeria. We want more people here who can design a thing, print it and sell it, and most of them will learn it from somebody like you."),
    quote("If you’re already doing the teaching, the least we can do is make the filament cheaper."),
    p(b(link("Apply to become a PlaSpool educator", "/educators")), ". And if you print something great with your class, send it to us. We’d love to see it."),
  ],
});
