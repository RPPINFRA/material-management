export const UNITS = [
  'MT',
  'Kg',
  'mts',
  'nos',
  'bag',
  'coil',
  'ltr',
  'pac',
  'cum',
  'cft',
  'set',
  'sqft',
  'pair',
];

export const toUnit = (text: string) =>
  UNITS.find((unit) => unit.toLowerCase() === text.trim().toLowerCase());
