// app/roadmap/page.tsx

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
// Impor KEDUA fungsi
import { generateDummyRoadmap } from "@/app/actions";
import { RoadmapClientPage } from "./client-page";

export default async function RoadmapPage() {
  const cookieStore = await cookies();
  const isGuest = cookieStore.get("guest")?.value === "true";

  if (isGuest) {
    // Generate dummy roadmap for guest
    const guestProfile = {
      name: "Guest User",
      preferred_career: "Software Engineer", // We will use this dummy default for guest for now, as cookies/localStorage in Server Components is tricky
      profile_completed: true,
    };
    const roadmapData = await generateDummyRoadmap(guestProfile);
    
    if ("error" in roadmapData && roadmapData.error) {
      return (
        <div className="flex flex-col min-h-screen items-center justify-center text-center">
          <h1 className="text-2xl font-bold text-red-600">
            Gagal Membuat Roadmap
          </h1>
        </div>
      );
    }

    return (
      <RoadmapClientPage
        profile={{
          ...guestProfile,
        }}
        roadmap={roadmapData.roadmap}
      />
    );
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return redirect("/auth/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", user.id)
    .single();

  // if (!profile || !profile.profile_completed) {
  //   return redirect("/protected/dashboard");
  // }

  // --- GANTI FUNGSI DI SINI ---

  // Panggil fungsi asli jika Anda ingin terhubung ke Gemini (gunakan saat produksi)
  // const roadmapData = await generateRoadmap(profile);

  // Panggil fungsi dummy untuk mempercepat pengembangan frontend
  const roadmapData = await generateDummyRoadmap(profile);

  // ---

  if ("error" in roadmapData && roadmapData.error) {
    return (
      <div className="flex flex-col min-h-screen items-center justify-center text-center">
        <h1 className="text-2xl font-bold text-red-600">
          Gagal Membuat Roadmap
        </h1>
      </div>
    );
  }

  return (
    <RoadmapClientPage
      profile={{
        ...profile,
        preferred_career: "Software Engineer", // inject dummy
      }}
      roadmap={roadmapData.roadmap}
    />
  );
}
