import { getAllCitiesOfCountry, getCitiesOfState, getStatesOfCountry } from "@countrystatecity/countries";
import { NextRequest, NextResponse } from "next/server";

export const revalidate = 86400;
export async function GET(request: NextRequest) {
  const country = request.nextUrl.searchParams.get("country")?.toUpperCase() ?? "";
  const region = request.nextUrl.searchParams.get("region") ?? "";
  const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (!/^[A-Z]{2}$/.test(country) || query.length < 2 || query.length > 80) return NextResponse.json({ error: "Elegí un país y escribí al menos dos letras." }, { status: 400 });
  if (!region && (await getStatesOfCountry(country)).length) return NextResponse.json({ error: "Elegí una región antes de buscar ciudades." }, { status: 400 });
  const cities = region ? await getCitiesOfState(country, region) : await getAllCitiesOfCountry(country);
  const folded = query.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase();
  const matches = cities.filter((city) => city.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase().includes(folded) && Number.isFinite(Number(city.latitude)) && Number.isFinite(Number(city.longitude))).slice(0, 30);
  return NextResponse.json(matches.map((city) => ({ id: String(city.id), name: city.name, latitude: Number(city.latitude), longitude: Number(city.longitude) })));
}
