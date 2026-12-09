import { getAllCitiesOfCountry, getCitiesOfState, getCountryByCode, getStatesOfCountry } from "@countrystatecity/countries";
import { createSupabaseServerClient } from "../../../../lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

export async function PUT(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Supabase no está configurado." }, { status: 503 });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Iniciá sesión." }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.countryCode !== "string" || typeof body.cityId !== "string" || typeof body.cityName !== "string") return NextResponse.json({ error: "La ubicación está incompleta." }, { status: 400 });
  const countryCode = body.countryCode.toUpperCase();
  const regionCode = typeof body.regionCode === "string" ? body.regionCode : "";
  if (!/^[A-Z]{2}$/.test(countryCode) || body.cityName.length > 120) return NextResponse.json({ error: "La ubicación no es válida." }, { status: 400 });
  const country = await getCountryByCode(countryCode);
  if (!country) return NextResponse.json({ error: "El país no existe en el catálogo." }, { status: 400 });
  const regions = await getStatesOfCountry(countryCode);
  const region = regionCode ? regions.find((item) => (item.iso2 || String(item.id)) === regionCode) : null;
  if (regions.length && !regionCode) return NextResponse.json({ error: "Elegí una región para validar la ciudad." }, { status: 400 });
  if (regionCode && !region) return NextResponse.json({ error: "La región no corresponde al país elegido." }, { status: 400 });
  const places = regionCode ? await getCitiesOfState(countryCode, regionCode) : await getAllCitiesOfCountry(countryCode);
  const city = places.find((place) => String(place.id) === body.cityId);
  if (!city || city.name !== body.cityName || !Number.isFinite(Number(city.latitude)) || !Number.isFinite(Number(city.longitude))) return NextResponse.json({ error: "La ciudad no coincide con los datos geográficos disponibles." }, { status: 400 });
  const { data: membership, error: memberError } = await supabase.from("couple_members").select("couple_id").eq("user_id", user.id).maybeSingle();
  if (memberError || !membership) return NextResponse.json({ error: "Primero vinculá tu cuenta a un espacio de pareja." }, { status: 403 });
  const { data: saved, error } = await supabase.from("couple_locations").upsert({
    couple_id: membership.couple_id, user_id: user.id, country_code: countryCode,
    country_name: country.name, region_code: regionCode || null,
    region_name: region?.name ?? null,
    city_id: body.cityId, city_name: city.name, latitude: Number(city.latitude), longitude: Number(city.longitude), updated_at: new Date().toISOString(),
  }, { onConflict: "couple_id,user_id" }).select("user_id,country_code,country_name,region_code,region_name,city_id,city_name,latitude,longitude,updated_at").single();
  if (error) return NextResponse.json({ error: "No se pudo guardar la ubicación. Revisá la configuración RLS de Supabase." }, { status: 500 });
  return NextResponse.json(saved);
}
