"use client";

import * as React from "react";
import { Input, Skeleton } from "@plaspool/ui";
import { Field, NATIVE_SELECT_CLASSES } from "../checkout/address-field";
import {
  districtChoicesFor,
  effectiveDistrict,
  fieldPatch,
  fieldRows,
  fieldValue,
  submittedAddress,
  wantsServiceAreas,
} from "../checkout/address-fields";
import { CountryField, isCountryServed } from "../checkout/country-field";
import { RegionField } from "../checkout/region-field";
import { BLANK_ADDRESS, NEW_ADDRESS, keyOfSaved, readSavedAddress } from "../checkout/saved-address";
import { SavedAddressList } from "../checkout/saved-address-list";
import type { Address } from "../data/checkout-api";
import { readDeliveryConfig, type DeliveryConfig, type DeliveryField } from "../data/delivery-config";
import { NO_PLACES, offeredStates, readDeliveryPlaces } from "../data/delivery-places";
import { listSavedAddresses } from "../data/orders-api";
import { listServiceAreas, type ServiceArea } from "../data/returns-api";

interface Loaded {
  config: DeliveryConfig;
  areas: ServiceArea[];
  saved: Address[];
}

/** The checkout's address form on its own. Reports what to submit, or null while it cannot be delivered to. */
export function DeliveryAddress({ onChange }: { onChange: (address: Address | null) => void }) {
  const [loaded, setLoaded] = React.useState<Loaded | null>(null);
  const [chosen, setChosen] = React.useState(NEW_ADDRESS);
  const [editing, setEditing] = React.useState(false);
  const [address, setAddress] = React.useState<Address>(BLANK_ADDRESS);
  const [places, setPlaces] = React.useState(NO_PLACES);

  React.useEffect(() => {
    let live = true;
    void Promise.all([readDeliveryConfig(), listSavedAddresses()]).then(async ([config, raw]) => {
      const areas = wantsServiceAreas(config) ? ((await listServiceAreas()) ?? []).filter((a) => a.key) : [];
      if (!live) return;
      const saved = raw.map(readSavedAddress).filter((a): a is Address => a !== null).slice(0, 3);
      if (saved[0]) {
        setChosen(keyOfSaved(0));
        setAddress(saved[0]);
      }
      setLoaded({ config, areas, saved });
    });
    return () => {
      live = false;
    };
  }, []);

  const country = (address.countryCode || loaded?.config.country.default || "NG").toUpperCase();
  React.useEffect(() => {
    let live = true;
    void readDeliveryPlaces(country).then((next) => live && setPlaces(next));
    return () => {
      live = false;
    };
  }, [country]);

  const report = React.useRef(onChange);
  React.useEffect(() => {
    report.current = onChange;
  });
  React.useEffect(() => {
    if (!loaded) return;
    const served = isCountryServed(loaded.config, address.countryCode);
    report.current(served ? submittedAddress(address, loaded.config, loaded.areas) : null);
  }, [address, loaded]);

  if (!loaded) return <Skeleton className="h-32 w-full" />;

  const { config, areas, saved } = loaded;
  const choices = districtChoicesFor(areas, address.region);
  const district = effectiveDistrict(address, config, areas, choices);
  const rows = fieldRows(config, choices, address);
  const edit = (patch: Partial<Address>) => setAddress((was) => ({ ...was, ...patch }));
  const incomplete =
    !isCountryServed(config, address.countryCode) ||
    rows.flat().some((f) => f.required && !fieldValue(address, f.key, district).trim());
  const formOpen = chosen === NEW_ADDRESS || editing || incomplete;

  const control = (field: DeliveryField) => {
    const id = `print-to-${field.key}`;
    const describedBy = field.help ? `${id}-help` : undefined;
    const value = fieldValue(address, field.key, district);
    const set = (next: string) => {
      setEditing(true);
      edit(fieldPatch(field.key, next));
    };
    return (
      <Field key={field.key} id={id} label={field.label} required={field.required} help={field.help}>
        {field.key === "district" ? (
          <select
            id={id}
            required={field.required}
            aria-describedby={describedBy}
            value={district ?? ""}
            onChange={(e) => set(e.target.value)}
            className={NATIVE_SELECT_CLASSES}
          >
            <option value="">{field.required ? "Choose one" : "Choose one (optional)"}</option>
            {choices.map((area) => (
              <option key={area.id} value={area.key}>
                {area.name}
              </option>
            ))}
          </select>
        ) : field.key === "region" ? (
          <RegionField
            id={id}
            field={field}
            countryCode={country}
            value={value}
            servedRegions={config.servedRegions}
            offered={offeredStates(places)}
            describedBy={describedBy}
            onChange={set}
          />
        ) : (
          <Input
            id={id}
            type={field.key === "phone" ? "tel" : "text"}
            required={field.required}
            maxLength={field.maxLength}
            autoComplete={field.autocomplete}
            aria-describedby={describedBy}
            value={value}
            onChange={(e) => set(e.target.value)}
          />
        )}
      </Field>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      {saved.length > 0 && (
        <SavedAddressList
          addresses={saved}
          chosen={chosen}
          current={address}
          editing={formOpen}
          onChoose={(key, next) => {
            setChosen(key);
            setEditing(false);
            setAddress(next);
          }}
          onEdit={() => setEditing(true)}
        />
      )}
      {formOpen && (
        <>
          <CountryField config={config} value={address.countryCode} onChange={(countryCode) => edit({ countryCode })} />
          {rows.map((row) =>
            row.length === 2 ? (
              <div key={row[0].key} className="grid grid-cols-2 gap-4">
                {row.map(control)}
              </div>
            ) : (
              control(row[0])
            ),
          )}
        </>
      )}
    </div>
  );
}
