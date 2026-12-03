"use client";

import React, { useState, useEffect } from "react";
import {
  parsePhoneNumber,
  getCountries,
  getCountryCallingCode,
  getExampleNumber,
} from "libphonenumber-js";
import examples from "libphonenumber-js/mobile/examples";
import countries from "i18n-iso-countries";
import enLocale from "i18n-iso-countries/langs/en.json";
import { Input } from "@/components/ui/input";
import { ListBox, Select } from "@heroui/react";
import { cn } from "@/lib/utils";

// Register the locale for country names
countries.registerLocale(enLocale);

interface PhoneInputProps {
  value?: string;
  onChange: (value: string | undefined) => void;
  placeholder?: string;
  disabled?: boolean;
  defaultCountry?: string;
  variant?: "primary" | "secondary";
  className?: string;
}

// Popular countries to show first
const POPULAR_COUNTRIES = ["IN", "US", "GB", "AU", "AE", "CA", "SG"];

export function PhoneInput({
  value = "",
  onChange,
  placeholder = "Enter phone number",
  disabled = false,
  defaultCountry = "IN",
  className, variant = "primary",
}: PhoneInputProps) {
  // Parse initial value once
  const parseInitialValue = (val: string) => {
    if (!val) return { country: defaultCountry, number: "" };

    try {
      const parsed = parsePhoneNumber(val, defaultCountry as any);
      if (parsed && parsed.country) {
        return { country: parsed.country, number: parsed.nationalNumber };
      }
      // If not parseable as E.164, treat as raw digits
      return { country: defaultCountry, number: val.replace(/[^\d]/g, "") };
    } catch {
      return { country: defaultCountry, number: val.replace(/[^\d]/g, "") };
    }
  };

  const initial = parseInitialValue(value);
  const [selectedCountry, setSelectedCountry] = useState(initial.country);
  const [phoneNumber, setPhoneNumber] = useState(initial.number);

  // Only sync when value is cleared externally or changed to a completely different number
  useEffect(() => {
    // If external value is empty, clear our state
    if (!value) {
      setPhoneNumber("");
      return;
    }

    // If the current value we're holding would produce the external value, don't re-parse
    // (this prevents the loop when we call onChange ourselves)
    const currentE164 = phoneNumber
      ? `+${getCountryCallingCode(selectedCountry as any)}${phoneNumber}`
      : "";

    if (currentE164 === value) {
      // This is our own value, don't re-parse
      return;
    }

    // External change detected (e.g., form reset or programmatic update)
    const parsed = parseInitialValue(value);
    setSelectedCountry(parsed.country);
    setPhoneNumber(parsed.number);
  }, [value]);

  const handleCountryChange = (country: string) => {
    setSelectedCountry(country);
    if (phoneNumber) {
      const callingCode = getCountryCallingCode(country as any);
      onChange(`+${callingCode}${phoneNumber}`);
    }
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target.value.replace(/[^\d]/g, ""); // Only allow digits

    // Get the maximum length for the selected country
    const maxLength = getMaxLengthForCountry(selectedCountry);
    const restrictedInput = maxLength ? input.slice(0, maxLength) : input;

    setPhoneNumber(restrictedInput);

    // Send E.164 format to parent
    if (restrictedInput) {
      const callingCode = getCountryCallingCode(selectedCountry as any);
      onChange(`+${callingCode}${restrictedInput}`);
    } else {
      onChange("");
    }
  };

  const getMaxLengthForCountry = (country: string): number | null => {
    try {
      const exampleNumber = getExampleNumber(country as any, examples);
      return exampleNumber ? exampleNumber.nationalNumber.length : null;
    } catch {
      return null;
    }
  };

  const getPlaceholderForCountry = (country: string): string => {
    try {
      const exampleNumber = getExampleNumber(country as any, examples);
      return exampleNumber ? exampleNumber.nationalNumber : placeholder;
    } catch {
      return placeholder;
    }
  };

  const getCountryCode = (country: string) => {
    try {
      return `+${getCountryCallingCode(country as any)}`;
    } catch {
      return "";
    }
  };

  const getCountryName = (countryCode: string): string => {
    const name = countries.getName(countryCode, "en");
    return name || countryCode;
  };

  // Get all countries and sort them
  const allCountries = getCountries();
  const popularCountries = POPULAR_COUNTRIES.filter((c) =>
    allCountries.includes(c as any)
  );
  const otherCountries = allCountries
    .filter((c) => !POPULAR_COUNTRIES.includes(c))
    .sort((a, b) => getCountryName(a).localeCompare(getCountryName(b)));

  return (
    <div className={cn("relative flex items-center", className)}>
      {/* Country Selector - Positioned as prefix inside input */}
      <div className="absolute inset-y-0 left-0 z-10 flex items-center">
        <Select
          variant={variant}
          value={selectedCountry}
          onChange={(country) => country !== null && handleCountryChange(String(country))}
          isDisabled={disabled}
          className="w-full"
        >
          <Select.Trigger className="inline-flex h-9 w-24 shrink-0 items-center justify-between gap-1 rounded-md border-0 bg-transparent px-2 text-xs shadow-none hover:bg-surface-secondary focus-visible:ring-0">
            <span className="inline-flex items-center gap-1 whitespace-nowrap text-sm">
              {selectedCountry} {getCountryCode(selectedCountry)}
            </span>
            <Select.Indicator />
          </Select.Trigger>
          <Select.Popover placement="bottom start" offset={4}>
            <ListBox>
              {/* Popular Countries */}
              {popularCountries.map((country) => (
                <ListBox.Item key={country} id={country} textValue={`${country} ${getCountryCode(country)} - ${getCountryName(country)}`}>
                  {country} {getCountryCode(country)} - {getCountryName(country)}
                  <ListBox.ItemIndicator />
                </ListBox.Item>
              ))}
              {popularCountries.length > 0 && otherCountries.length > 0 && (
                <ListBox.Item
                  id="__separator__"
                  textValue=""
                  isDisabled
                  className="border-t my-1 p-0 h-0 min-h-0"
                  aria-hidden="true"
                />
              )}
              {/* Other Countries */}
              {otherCountries.map((country) => (
                <ListBox.Item key={country} id={country} textValue={`${country} ${getCountryCode(country)} - ${getCountryName(country)}`}>
                  {country} {getCountryCode(country)} - {getCountryName(country)}
                  <ListBox.ItemIndicator />
                </ListBox.Item>
              ))}
            </ListBox>
          </Select.Popover>
        </Select>
      </div>

      {/* Phone Number Input - With left padding for the country selector */}
      <Input
        type="tel"
        value={phoneNumber}
        onChange={handlePhoneChange}
        placeholder={getPlaceholderForCountry(selectedCountry)}
        disabled={disabled}
        className="pl-28"
        variant={variant}
      />
    </div>
  );
}