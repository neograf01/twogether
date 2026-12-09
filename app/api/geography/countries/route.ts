import { getCountries } from "@countrystatecity/countries";
import { NextResponse } from "next/server";

export const revalidate = 86400;
export async function GET() {
  const countries = await getCountries();
  return NextResponse.json(countries.map(({ iso2, name }) => ({ code: iso2, name })).sort((a, b) => a.name.localeCompare(b.name)));
}
