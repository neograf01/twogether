import { createSupabaseServerClient } from "../../../lib/supabase/server";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export async function GET() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Supabase no está configurado." }, { status: 503 });
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Iniciá sesión para ver el espacio compartido." }, { status: 401 });
  const { data: membership, error } = await supabase.from("couple_members").select("couple_id").eq("user_id", user.id).maybeSingle();
  if (error) return NextResponse.json({ error: "No se pudo consultar el espacio de pareja." }, { status: 500 });
  if (!membership) return NextResponse.json({ couple: null, locations: [] });
  const [space, members, locations] = await Promise.all([
    supabase.from("couple_spaces").select("id,name").eq("id", membership.couple_id).single(),
    supabase.from("couple_members").select("user_id,role").eq("couple_id", membership.couple_id),
    supabase.from("couple_locations").select("user_id,country_code,country_name,region_code,region_name,city_id,city_name,latitude,longitude,updated_at").eq("couple_id", membership.couple_id),
  ]);
  if (space.error || members.error || locations.error) return NextResponse.json({ error: "No se pudo cargar el espacio compartido." }, { status: 500 });
  const ids = (members.data ?? []).map((member) => member.user_id);
  const { data: profiles } = await supabase.from("profiles").select("id,display_name").in("id", ids);
  return NextResponse.json({ couple: space.data, members: (members.data ?? []).map((member) => ({ ...member, display_name: profiles?.find((profile) => profile.id === member.user_id)?.display_name || "Integrante" })), locations: locations.data ?? [], userId: user.id });
}
