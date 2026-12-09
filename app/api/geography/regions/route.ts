import { getStatesOfCountry } from "@countrystatecity/countries";
import { NextRequest, NextResponse } from "next/server";

export const revalidate = 86400;
export async function GET(request: NextRequest) {
  const country = request.nextUrl.searchParams.get("country")?.toUpperCase() ?? "";
  if (!/^[A-Z]{2}$/.test(country)) return NextResponse.json({ error: "País no válido." }, { status: 400 });
  const regions = await getStatesOfCountry(country);
  return NextResponse.json(regions.map(({ iso2, name, id }) => ({ code: iso2 || String(id), name })).sort((a, b) => a.name.localeCompare(b.name)));
}
