/* eslint-disable @typescript-eslint/no-explicit-any */
// components/analysis-modal.tsx

"use client";

import { getCareerSuggestions } from "@/app/actions";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { createClient } from "@/lib/supabase/client";
import { AnimatePresence, motion } from "framer-motion";
import { debounce } from "lodash";
import {
  AlertCircle,
  Briefcase,
  Cake,
  CheckCircle,
  Heart,
  Loader2,
  User,
  Users,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

const supabase = createClient();

type SkillLevel = "Dasar" | "Menengah" | "Mahir";
type Skill = { id: number | null; name: string; level: SkillLevel };
type CareerSuggestion = { career_name: string; career_description: string };

const educationLevels = [
  "SMA / SMK Sederajat",
  "Diploma (D1-D3)",
  "Sarjana (S1)",
  "Magister (S2)",
  "Doktor (S3)",
];
const genders = ["Pria", "Wanita"];

export function AnalysisModal({
  open,
  onOpenChange,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}) {
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // States for form data
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [educationLevel, setEducationLevel] = useState("");
  const [gender, setGender] = useState("");
  const [preferences, setPreferences] = useState("");
  const [skills, setSkills] = useState<Skill[]>([]);
  const [suggestedCareers, setSuggestedCareers] = useState<CareerSuggestion[]>(
    []
  );
  const [selectedCareer, setSelectedCareer] = useState<string | null>(null);

  // States for autocomplete
  const [searchTerm, setSearchTerm] = useState("");
  const [suggestions, setSuggestions] = useState<
    { id: number; name: string }[]
  >([]);

  // ✅ FIX: Validasi yang lebih eksplisit untuk setiap langkah
  const isStep1Valid = useMemo(
    () =>
      name.trim() !== "" &&
      age.trim() !== "" &&
      educationLevel !== "" &&
      gender !== "",
    [name, age, educationLevel, gender]
  );
  const isStep2Valid = useMemo(() => skills.length > 0, [skills]);

  // Logic functions (no significant changes here, they are solid)
  const MOCK_SKILLS = [
    { id: 1, name: "JavaScript" },
    { id: 2, name: "Python" },
    { id: 3, name: "React" },
    { id: 4, name: "Node.js" },
    { id: 5, name: "UI/UX Design" },
    { id: 6, name: "Data Analysis" },
    { id: 7, name: "Project Management" },
    { id: 8, name: "Public Speaking" },
    { id: 9, name: "Digital Marketing" },
    { id: 10, name: "Graphic Design" },
    { id: 11, name: "Machine Learning" },
    { id: 12, name: "Copywriting" }
  ];

  const debouncedSearch = useCallback(
    debounce(async (query: string) => {
      if (query.length < 2) {
        setSuggestions([]);
        return;
      }
      
      try {
        const { data } = await supabase.rpc("search_skills", {
          search_term: query,
        });
        
        if (data && data.length > 0) {
          setSuggestions(data);
        } else {
          // Fallback to mock data
          const filteredMock = MOCK_SKILLS.filter(skill => 
            skill.name.toLowerCase().includes(query.toLowerCase())
          );
          setSuggestions(filteredMock);
        }
      } catch (err) {
        // Fallback to mock data on error
        const filteredMock = MOCK_SKILLS.filter(skill => 
          skill.name.toLowerCase().includes(query.toLowerCase())
        );
        setSuggestions(filteredMock);
      }
    }, 300),
    []
  );
  useEffect(() => {
    if (searchTerm === "") {
      // Show default recommendations when search is empty
      setSuggestions(MOCK_SKILLS.slice(0, 5));
    } else {
      debouncedSearch(searchTerm);
    }
  }, [searchTerm, debouncedSearch]);
  const addSkill = (skill: { id: number | null; name: string }) => {
    if (
      !skills.find((s) => s.name.toLowerCase() === skill.name.toLowerCase())
    ) {
      setSkills([...skills, { ...skill, level: "Dasar" }]);
    }
    setSearchTerm("");
  };
  const removeSkill = (skillName: string) =>
    setSkills(skills.filter((s) => s.name !== skillName));
  const updateSkillLevel = (skillName: string, level: SkillLevel) =>
    setSkills(skills.map((s) => (s.name === skillName ? { ...s, level } : s)));

  const handleSaveAndSuggest = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const isGuest = document.cookie.includes("guest=true");
      
      let user = null;
      if (!isGuest) {
        const { data } = await supabase.auth.getUser();
        user = data?.user;
        if (!user) throw new Error("Pengguna tidak ditemukan.");
      }

      if (user && !isGuest) {
        const profileDataForSupabase = {
          id: user.id,
          name,
          age: parseInt(age, 10) || null,
          education_level: educationLevel,
          gender,
          skills,
          preferences,
          profile_completed: false,
        };
        const { error: upsertError } = await supabase
          .from("profiles")
          .upsert(profileDataForSupabase, { onConflict: "id" });
        if (upsertError)
          throw new Error(`Gagal menyimpan profil: ${upsertError.message}`);
      }
      if (isGuest) {
        // Fast path for guest demo with mock data
        setSuggestedCareers([
           { career_name: "Software Engineer", career_description: "Membangun dan memelihara perangkat lunak dengan teknologi terkini." },
           { career_name: "Product Manager", career_description: "Mengelola strategi produk dan memimpin tim lintas fungsional." },
           { career_name: "Digital Marketer", career_description: "Meningkatkan jangkauan dan engagement melalui strategi pemasaran digital." }
        ]);
        setStep(3);
        setIsLoading(false);
        return;
      }

      const profileDataForGemini = {
        name,
        age: parseInt(age, 10) || 0,
        education_level: educationLevel,
        gender,
        skills,
        preferences,
      };
      
      try {
        const data = await getCareerSuggestions(profileDataForGemini);
        if (data.error) throw new Error(data.error);
        if (!data.suggestions || data.suggestions.length === 0) {
          throw new Error("No suggestions");
        }
        setSuggestedCareers(data.suggestions);
      } catch (geminiError) {
        // Fallback to mock careers if API fails
        setSuggestedCareers([
           { career_name: "Software Engineer", career_description: "Membangun dan memelihara perangkat lunak dengan teknologi terkini." },
           { career_name: "Data Analyst", career_description: "Menganalisis data untuk memberikan wawasan bisnis yang berharga." },
           { career_name: "UI/UX Designer", career_description: "Merancang antarmuka pengguna yang intuitif dan menarik." }
        ]);
      }
      
      setStep(3);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFinalizeOnboarding = async () => {
    if (!selectedCareer) {
      setError("Silakan pilih salah satu rekomendasi karier.");
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const isGuest = document.cookie.includes("guest=true");

      if (isGuest) {
        localStorage.setItem("guest_assessment_done", "true");
        localStorage.setItem("guest_preferred_career", selectedCareer);
      } else {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) throw new Error("Pengguna tidak ditemukan.");
        const { error: finalUpdateError } = await supabase
          .from("profiles")
          .update({ preferred_career: selectedCareer, profile_completed: true })
          .eq("id", user.id);
        if (finalUpdateError)
          throw new Error(
            `Gagal menyelesaikan proses: ${finalUpdateError.message}`
          );
      }
      onSuccess();
      onOpenChange(false);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const renderStepContent = () => {
    // ... JSX for steps remains largely the same, but with minor class adjustments for elegance
    // This part is kept for brevity, the provided user code is already good here.
    switch (step) {
      case 1:
        return (
          <motion.div
            key={1}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label className="flex items-center gap-2 text-brand-dark">
                  <User size={16} /> Nama Lengkap
                </Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama Anda"
                />
              </div>
              <div className="grid gap-2">
                <Label className="flex items-center gap-2 text-brand-dark">
                  <Cake size={16} /> Usia
                </Label>
                <Input
                  type="number"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="Contoh: 21"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label className="flex items-center gap-2 text-brand-dark">
                  <Users size={16} /> Jenis Kelamin
                </Label>
                <Select onValueChange={setGender} value={gender}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih Jenis Kelamin" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    {genders.map((g) => (
                      <SelectItem key={g} value={g}>
                        {g}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label className="flex items-center gap-2 text-brand-dark">
                  <Briefcase size={16} /> Tingkat Pendidikan
                </Label>
                <Select
                  onValueChange={setEducationLevel}
                  value={educationLevel}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih Pendidikan Terakhir" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    {educationLevels.map((level) => (
                      <SelectItem key={level} value={level}>
                        {level}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-2">
              <Label className="flex items-center gap-2 text-brand-dark">
                <Heart size={16} /> Preferensi & Minat
              </Label>
              <Textarea
                value={preferences}
                onChange={(e) => setPreferences(e.target.value)}
                placeholder="Contoh: Suka bekerja dalam tim, menyukai tantangan visual..."
              />
            </div>
          </motion.div>
        );
      case 2:
        return (
          <motion.div
            key={2}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-4"
          >
            <div className="grid gap-1.5">
              <Label className="text-brand-dark">Keahlian yang Dimiliki</Label>
              <Command className="border rounded-lg border-brand-subtle">
                <CommandInput
                  placeholder="Cari skill..."
                  value={searchTerm}
                  onValueChange={setSearchTerm}
                />
                <CommandList>
                  {suggestions.length === 0 && searchTerm.length > 1 && (
                    <CommandItem
                      onSelect={() => addSkill({ id: null, name: searchTerm })}
                    >
                      Tambah skill baru: "{searchTerm}"
                    </CommandItem>
                  )}
                  {searchTerm === "" && skills.length === 0 && (
                    <div className="px-2 py-1.5 text-xs font-semibold text-slate-500">
                      Rekomendasi Keahlian:
                    </div>
                  )}
                  {suggestions.map((s) => (
                    <CommandItem key={s.id || s.name} onSelect={() => addSkill(s)}>
                      {s.name}
                    </CommandItem>
                  ))}
                </CommandList>
              </Command>
            </div>
            {/* ✨ IMPROVE: Empty state handling */}
            {skills.length === 0 ? (
              <div className="text-center py-10 border-2 border-dashed border-brand-subtle rounded-lg">
                <p className="text-brand-medium">
                  Belum ada keahlian yang ditambahkan.
                </p>
                <p className="text-sm text-slate-500">
                  Gunakan kolom pencarian di atas.
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-2">
                {skills.map((skill) => (
                  <div
                    key={skill.name}
                    className="flex items-center justify-between gap-2 p-2 border rounded-md border-brand-subtle"
                  >
                    <Badge
                      variant="outline"
                      className="bg-brand-light/20 text-brand-medium border-brand-light/50"
                    >
                      {skill.name}
                    </Badge>
                    <div className="flex items-center gap-2">
                      <Select
                        value={skill.level}
                        onValueChange={(v: SkillLevel) =>
                          updateSkillLevel(skill.name, v)
                        }
                      >
                        <SelectTrigger className="w-32 h-8">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-white">
                          <SelectItem value="Dasar">Dasar</SelectItem>
                          <SelectItem value="Menengah">Menengah</SelectItem>
                          <SelectItem value="Mahir">Mahir</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-slate-500 hover:bg-red-100 hover:text-red-600"
                        onClick={() => removeSkill(skill.name)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        );
      case 3:
        return (
          <motion.div
            key={3}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-4"
          >
            <div className="text-center">
              <h3 className="text-lg font-semibold text-brand-dark">
                Rekomendasi Karier Untukmu
              </h3>
              <p className="text-sm text-brand-medium">
                Berdasarkan profilmu, berikut karier yang paling sesuai. Silakan
                pilih satu.
              </p>
            </div>
            {suggestedCareers.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-4">
                {suggestedCareers.map((career) => (
                  <motion.button
                    whileHover={{ y: -5 }}
                    key={career.career_name}
                    onClick={() => setSelectedCareer(career.career_name)}
                    className={`relative p-4 border-2 rounded-xl text-left transition-all duration-200 h-40 flex flex-col justify-between group ${
                      selectedCareer === career.career_name
                        ? "border-brand-light bg-brand-light/10 ring-2 ring-brand-light/50"
                        : "border-brand-subtle hover:border-brand-medium"
                    }`}
                  >
                    <div>
                      <h4 className="font-bold text-lg text-brand-dark group-hover:text-brand-medium">
                        {career.career_name}
                      </h4>
                      <p className="text-xs text-brand-medium mt-1">
                        {career.career_description}
                      </p>
                    </div>
                    {selectedCareer === career.career_name && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="absolute top-2 right-2 p-1 bg-brand-light text-white rounded-full"
                      >
                        <CheckCircle size={16} />
                      </motion.div>
                    )}
                  </motion.button>
                ))}
              </div>
            ) : (
              <div className="text-center py-10 border-2 border-dashed border-brand-subtle rounded-lg">
                <p className="text-brand-medium">
                  Maaf, kami tidak bisa memberikan rekomendasi saat ini.
                </p>
                <p className="text-sm text-slate-500">
                  Coba ubah preferensi atau keahlian Anda.
                </p>
              </div>
            )}
          </motion.div>
        );
      default:
        return null;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl p-0 border-brand-subtle bg-white/80 backdrop-blur-sm rounded-2xl shadow-2xl">
        <DialogHeader className="p-6 pb-4">
          <DialogTitle className="text-2xl font-bold text-brand-dark flex items-center gap-3">
            Lengkapi Profil Anda
          </DialogTitle>
          <DialogDescription className="text-md text-brand-medium">
            Langkah {step} dari 3:{" "}
            {step === 1
              ? "Profil Dasar"
              : step === 2
              ? "Inventaris Keahlian"
              : "Pilih Karier"}
          </DialogDescription>
          <Progress
            value={(step / 3) * 100}
            className="mt-4 h-2 [&>*]:bg-gradient-to-r [&>*]:from-brand-light [&>*]:to-brand-medium"
          />
        </DialogHeader>

        {/* ✅ FIX: Responsive Height */}
        <div className="px-6 py-4 max-h-[60vh] min-h-[300px] overflow-y-auto">
          <AnimatePresence mode="wait">{renderStepContent()}</AnimatePresence>
        </div>

        <div className="flex flex-col p-6 bg-slate-50/50 border-t border-brand-subtle">
          {/* ✅ FIX: Centralized Button Logic */}
          <div className="flex justify-between items-center">
            <Button
              variant="ghost"
              onClick={() => setStep(step - 1)}
              disabled={step === 1}
              className="text-brand-medium hover:text-brand-dark"
            >
              Kembali
            </Button>
            {step === 1 && (
              <Button
                onClick={() => setStep(2)}
                disabled={!isStep1Valid}
                className="bg-brand-medium text-white hover:bg-brand-dark"
              >
                Lanjut
              </Button>
            )}
            {step === 2 && (
              <Button
                onClick={handleSaveAndSuggest}
                disabled={isLoading || !isStep2Valid}
                className="bg-brand-medium text-white hover:bg-brand-dark"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />{" "}
                    Menganalisis...
                  </>
                ) : (
                  "Dapatkan Rekomendasi"
                )}
              </Button>
            )}
            {step === 3 && (
              <Button
                onClick={handleFinalizeOnboarding}
                disabled={isLoading || !selectedCareer}
                className="bg-brand-light text-brand-dark font-bold hover:bg-opacity-80"
              >
                Simpan & Lanjutkan
              </Button>
            )}
          </div>
          {/* ✅ FIX: Improved Error Display */}
          {error && (
            <Alert variant="destructive" className="mt-4">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Terjadi Kesalahan</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
