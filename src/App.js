import React, { useState, useEffect, useRef } from "react";
import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  LabelList,
} from "recharts";
import {
  Trophy,
  BookOpen,
  Target,
  ClipboardCheck,
  GraduationCap,
  FlaskConical,
  Microscope,
  Compass,
  Download,
  ChevronLeft,
  ChevronRight,
  Settings,
  X,
  Save,
  Plus,
  Trash2,
  Image as ImageIcon,
  Upload,
} from "lucide-react";

const VIBRANT_COLORS = [
  "#00afec",
  "#fe7a00",
  "#202377",
  "#10b981",
  "#8b5cf6",
  "#f43f5e",
];

const initialStudentsData = [
  {
    id: 1,
    name: "Örnek Öğrenci",
    class: "6B",
    writtenScore: 100,
    monthlyAvg: 15.0,
    kktSuccess: 100.0,
    homeworkCompletion: 100,
    performanceLevel: "Mükemmel",
    examData: [
      { month: "Ekim", net: 15.0 },
      { month: "Kasım", net: 15.0 },
      { month: "Aralık", net: 15.0 },
      { month: "Ocak", net: 15.0 },
      { month: "Şubat", net: 15.0 },
      { month: "Mart", net: 15.0 },
    ],
    missingOutcomes: [{ title: "Veriler henüz yüklenmedi.", success: 0 }],
    parentComment:
      "Lütfen ayarlardan 'TXT Dosyası Seç' butonu ile 6B sınıfı veri dosyasını yükleyin.",
    roadmap: ["TXT dosyası yüklendiğinde bu alan otomatik dolacaktır."],
  },
];

const PerformanceCard = ({ icon: Icon, label, value, color }) => (
  <div
    className="bg-white p-4 rounded-xl shadow-sm border-l-4"
    style={{ borderLeftColor: color }}
  >
    <div className="flex items-center gap-3 mb-2">
      <div className="p-2 rounded-lg" style={{ backgroundColor: `${color}15` }}>
        <Icon size={20} style={{ color: color }} />
      </div>
      <span className="text-gray-500 text-[10px] font-semibold uppercase tracking-wider">
        {label}
      </span>
    </div>
    <div className="text-2xl font-bold" style={{ color: "#202377" }}>
      {value}
    </div>
  </div>
);

const App = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [students, setStudents] = useState(initialStudentsData);
  const [isLibraryLoaded, setIsLibraryLoaded] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [logoUrl, setLogoUrl] = useState(null);

  const fileInputRef = useRef(null);
  const txtInputRef = useRef(null);
  const currentStudent = students[currentIndex] || students[0];

  useEffect(() => {
    if (typeof window !== "undefined" && !window.html2pdf) {
      const script = document.createElement("script");
      script.src =
        "https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js";
      script.async = true;
      script.onload = () => setIsLibraryLoaded(true);
      document.body.appendChild(script);
    } else {
      setIsLibraryLoaded(true);
    }
  }, []);

  const downloadPDF = () => {
    if (!window.html2pdf) return;
    setIsGenerating(true);
    const element = document.getElementById("report-page");
    const studentName = currentStudent.name.replace(/\s+/g, "_");

    const opt = {
      margin: [0, 0, 0, 0],
      filename: `${studentName}.pdf`, // PDF adı öğrencinin adı soyadı olarak ayarlandı
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, logging: false },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
    };

    window
      .html2pdf()
      .from(element)
      .set(opt)
      .save()
      .then(() => setIsGenerating(false));
  };

  const handleUpdateStudent = (field, value) => {
    const updatedStudents = [...students];
    updatedStudents[currentIndex] = {
      ...updatedStudents[currentIndex],
      [field]: value,
    };
    setStudents(updatedStudents);
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (file && (file.type === "image/png" || file.type === "image/jpeg")) {
      const reader = new FileReader();
      reader.onloadend = () => setLogoUrl(reader.result);
      reader.readAsDataURL(file);
    } else {
      alert("Lütfen bir resim dosyası seçin.");
    }
  };

  const handleUpdateExamData = (idx, val) => {
    let numVal = parseFloat(val);
    if (isNaN(numVal)) numVal = 0;
    if (numVal > 20) numVal = 20; // 20 net sınırı
    if (numVal < 0) numVal = 0; // 0 net sınırı

    const updatedExams = [...currentStudent.examData];
    updatedExams[idx].net = numVal;

    const sum = updatedExams.reduce((acc, curr) => acc + curr.net, 0);
    handleUpdateStudent("examData", updatedExams);
    handleUpdateStudent(
      "monthlyAvg",
      Number((sum / updatedExams.length).toFixed(2))
    );
  };

  const handleUpdateOutcome = (idx, field, val) => {
    const updated = [...currentStudent.missingOutcomes];
    updated[idx] = {
      ...updated[idx],
      [field]: field === "success" ? Number(val) : val,
    };
    handleUpdateStudent("missingOutcomes", updated);
  };

  // TXT Yükleme ve Parse Etme Fonksiyonu
  const handleTxtUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      let text = event.target.result.replace(/\\s*/g, "");
      const studentBlocks = text.split("Öğrenci adı: ").slice(1);

      if (studentBlocks.length === 0) {
        alert("Dosya formatı anlaşılamadı. Lütfen doğru TXT dosyasını seçin.");
        return;
      }

      const parsedStudents = studentBlocks.map((block, index) => {
        const nameMatch = block.match(/^(.*?)(?:\r?\n|$)/);
        const name = nameMatch ? nameMatch[1].trim() : `Öğrenci ${index + 1}`;

        const classMatch = block.match(/Sınıf:\s*(.*?)(?:\r?\n|$)/);
        const className = classMatch ? classMatch[1].trim() : "6B";

        const writtenMatch = block.match(/Yazılı sınav notu:\s*(\d+)/);
        const writtenScore = writtenMatch ? parseInt(writtenMatch[1]) : 0;

        const kktMatch = block.match(/KKT Başarı yüzdesi:\s*%?([\d,]+)/);
        const kktSuccess = kktMatch
          ? parseFloat(kktMatch[1].replace(",", "."))
          : 0;

        const hwMatch = block.match(/Ödev yapma yüzdesi:\s*%?([\d,]+)/);
        const homeworkCompletion = hwMatch
          ? parseFloat(hwMatch[1].replace(",", "."))
          : 0;

        const avgMatch = block.match(/Deneme ortalaması:\s*([-]?\d+(?:,\d+)?)/);
        const monthlyAvg = avgMatch
          ? parseFloat(avgMatch[1].replace(",", "."))
          : 0;

        const examData = [];
        const examRegex = /Deneme \d+:.*?\((.*?)\) - Net: ([-]?\d+(?:,\d+)?)/g;
        let match;
        while ((match = examRegex.exec(block)) !== null) {
          examData.push({
            month: match[1].trim(),
            net: parseFloat(match[2].replace(",", ".")),
          });
        }

        // Eğer dosyada 6 sınav tam yoksa boş olanları 0 olarak tamamla
        while (examData.length < 6) {
          examData.push({ month: `Sınav ${examData.length + 1}`, net: 0 });
        }

        const missingOutcomes = [];
        const outcomeRegex =
          /\\?\*\s*(.*?)\s*-\s*Başarı yüzdesi:\s*%?([\d,]+)/g;
        while ((match = outcomeRegex.exec(block)) !== null) {
          missingOutcomes.push({
            title: match[1].trim(),
            success: parseFloat(match[2].replace(",", ".")),
          });
        }

        const parentMatch = block.match(
          /Veliye açıklama:\s*([\s\S]*?)(?=Öğretmene açıklama:|$)/
        );
        const parentComment = parentMatch
          ? parentMatch[1].trim().replace(/\n/g, " ")
          : "";

        const roadmapMatch = block.match(
          /Başarı yol haritası:\s*([\s\S]*?)(?=Veliye açıklama:|$)/
        );
        let roadmap = [];
        if (roadmapMatch) {
          roadmap = roadmapMatch[1]
            .split(/(?<=\.)\s+/)
            .map((s) => s.trim().replace(/\n/g, " "))
            .filter((s) => s.length > 5);
        }

        let performanceLevel = "Gelişmeye Açık";
        if (monthlyAvg >= 13) performanceLevel = "Mükemmel";
        else if (monthlyAvg >= 11) performanceLevel = "Çok İyi";
        else if (monthlyAvg >= 9) performanceLevel = "İyi / Çok İyi";
        else if (monthlyAvg >= 6.5) performanceLevel = "Gelişmeye Açık";
        else performanceLevel = "Acil Destek Gerekli";

        return {
          id: index + 1,
          name,
          class: className,
          writtenScore,
          monthlyAvg,
          kktSuccess,
          homeworkCompletion,
          performanceLevel,
          examData,
          missingOutcomes,
          parentComment,
          roadmap,
        };
      });

      setStudents(parsedStudents);
      setCurrentIndex(0);
      setIsEditModalOpen(false);
      alert(
        `${parsedStudents.length} öğrencinin raporu başarıyla içe aktarıldı!`
      );
    };
    reader.readAsText(file);
  };

  return (
    <div className="min-h-screen bg-gray-100 font-sans p-4 md:p-8">
      {/* Üst Kontrol Paneli */}
      <div className="max-w-[210mm] mx-auto mb-6 flex flex-col md:flex-row gap-4 items-center justify-between print:hidden">
        <div className="flex items-center gap-4 bg-white p-2 rounded-full shadow-lg">
          <button
            onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
            className="p-2 bg-gray-50 rounded-full hover:bg-gray-200 disabled:opacity-30 transition-all"
            disabled={currentIndex === 0 || isGenerating}
          >
            <ChevronLeft size={24} />
          </button>
          <div className="px-4 border-x flex flex-col items-center min-w-[120px]">
            <span className="text-[10px] text-gray-400 font-black uppercase tracking-tighter">
              ÖĞRENCİ SEÇİMİ
            </span>
            <span className="font-bold text-[#202377]">
              {currentIndex + 1} / {students.length}
            </span>
          </div>
          <button
            onClick={() =>
              setCurrentIndex((prev) => Math.min(students.length - 1, prev + 1))
            }
            className="p-2 bg-gray-50 rounded-full hover:bg-gray-200 disabled:opacity-30 transition-all"
            disabled={currentIndex === students.length - 1 || isGenerating}
          >
            <ChevronRight size={24} />
          </button>
        </div>

        <div className="flex gap-3">
          <button
            onClick={() => setIsEditModalOpen(true)}
            className="flex items-center gap-2 bg-white border-2 border-[#202377] text-[#202377] px-6 py-2 rounded-full font-bold shadow-md hover:bg-[#202377] hover:text-white transition-all transform hover:scale-105"
          >
            <Settings size={20} />
            Verileri Düzenle / Logo Yükle
          </button>

          <button
            onClick={downloadPDF}
            disabled={!isLibraryLoaded || isGenerating}
            className={`flex items-center gap-2 px-6 py-2 rounded-full font-bold shadow-lg transition-all transform hover:scale-105 active:scale-95 ${
              isGenerating
                ? "bg-gray-400 cursor-not-allowed"
                : "bg-[#fe7a00] text-white hover:bg-[#e66e00]"
            }`}
          >
            {isGenerating ? (
              <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>
            ) : (
              <Download size={20} />
            )}
            {isGenerating ? "Hazırlanıyor..." : "PDF İndir"}
          </button>
        </div>
      </div>

      {/* Düzenleme Modalı */}
      {isEditModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl overflow-hidden animate-in fade-in zoom-in duration-300">
            <div className="bg-[#202377] p-6 text-white flex justify-between items-center">
              <div className="flex items-center gap-3">
                <Settings className="animate-spin-slow text-[#fe7a00]" />
                <h3 className="text-xl font-black uppercase tracking-tight">
                  Kapsamlı Veri & Logo Güncelleme
                </h3>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="p-2 hover:bg-white/20 rounded-full transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto max-h-[75vh] custom-scrollbar space-y-8">
              {/* TXT Veri Yükleme Bölümü */}
              <section className="bg-indigo-50 p-6 rounded-2xl border-2 border-dashed border-indigo-200">
                <h4 className="text-[#202377] font-black text-xs uppercase tracking-widest mb-4 flex items-center gap-2">
                  <Upload size={16} /> TXT RAPORUNDAN OTOMATİK VERİ YÜKLE
                </h4>
                <div className="flex flex-col md:flex-row items-center gap-6">
                  <div className="flex-1 space-y-2">
                    <p className="text-sm text-gray-600 font-medium">
                      Sistemin sağladığı{" "}
                      <span className="font-bold">
                        "6B Sınıfı Fen Bilimleri...txt"
                      </span>{" "}
                      dosyasını seçerek tüm öğrencilerin verilerini (sınav
                      notları, netler, eksik kazanımlar ve öğretmen yorumları)
                      tek tıkla güncelleyebilirsiniz.
                    </p>
                  </div>
                  <button
                    onClick={() => txtInputRef.current.click()}
                    className="bg-[#202377] text-white px-6 py-3 rounded-xl font-bold shadow-lg hover:bg-[#151752] transition-all flex items-center gap-2 shrink-0"
                  >
                    <Download size={18} className="rotate-180" /> TXT DOSYASI
                    SEÇ
                  </button>
                  <input
                    type="file"
                    accept=".txt"
                    ref={txtInputRef}
                    onChange={handleTxtUpload}
                    className="hidden"
                  />
                </div>
              </section>

              {/* Logo Bölümü */}
              <section className="bg-gray-50 p-6 rounded-2xl border-2 border-dashed border-gray-200">
                <h4 className="text-[#202377] font-black text-xs uppercase tracking-widest mb-4 flex items-center gap-2">
                  <ImageIcon size={16} /> OKUL LOGOSU YÜKLE
                </h4>
                <div className="flex items-center gap-6">
                  <div className="w-24 h-24 bg-white border-2 border-gray-100 rounded-2xl flex items-center justify-center overflow-hidden">
                    {logoUrl ? (
                      <img
                        src={logoUrl}
                        alt="Logo"
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <div className="text-gray-300 text-[10px] font-bold">
                        Boş
                      </div>
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <p className="text-sm text-gray-500 font-medium italic">
                      Sadece PNG dosyaları tavsiye edilir. Logo sol üst köşedeki
                      alana tam sığacaktır.
                    </p>
                    <button
                      onClick={() => fileInputRef.current.click()}
                      className="bg-[#00afec] text-white px-6 py-2 rounded-xl font-bold shadow-md hover:bg-[#0096cc] transition-all flex items-center gap-2"
                    >
                      <Upload size={18} /> LOGO SEÇ (.PNG)
                    </button>
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleLogoUpload}
                      accept="image/*"
                      className="hidden"
                    />
                  </div>
                </div>
              </section>

              {/* Temel Bilgiler & Sınavlar */}
              <div className="grid grid-cols-2 gap-8">
                <div className="space-y-4">
                  <h4 className="text-[#fe7a00] font-black text-xs uppercase tracking-widest border-b pb-2">
                    1. Öğrenci Bilgileri ({currentStudent.name})
                  </h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                      <label className="text-[10px] font-bold text-gray-400 uppercase">
                        Ad Soyad
                      </label>
                      <input
                        type="text"
                        value={currentStudent.name}
                        onChange={(e) =>
                          handleUpdateStudent("name", e.target.value)
                        }
                        className="w-full p-2 bg-gray-100 rounded-lg font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-gray-400 uppercase">
                        Yazılı Notu
                      </label>
                      <input
                        type="number"
                        value={currentStudent.writtenScore}
                        onChange={(e) =>
                          handleUpdateStudent(
                            "writtenScore",
                            Number(e.target.value)
                          )
                        }
                        className="w-full p-2 bg-gray-100 rounded-lg font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-gray-400 uppercase">
                        KKT Başarı %
                      </label>
                      <input
                        type="number"
                        value={currentStudent.kktSuccess}
                        onChange={(e) =>
                          handleUpdateStudent(
                            "kktSuccess",
                            Number(e.target.value)
                          )
                        }
                        className="w-full p-2 bg-gray-100 rounded-lg font-bold"
                      />
                    </div>
                  </div>
                </div>
                <div className="space-y-4">
                  <h4 className="text-[#00afec] font-black text-xs uppercase tracking-widest border-b pb-2">
                    2. Deneme Netleri (0-20)
                  </h4>
                  <div className="grid grid-cols-3 gap-3">
                    {currentStudent.examData.map((exam, idx) => (
                      <div key={idx}>
                        <label className="text-[9px] font-bold text-gray-400 uppercase">
                          {exam.month}
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          max="20"
                          min="0"
                          value={exam.net}
                          onChange={(e) =>
                            handleUpdateExamData(idx, e.target.value)
                          }
                          className="w-full p-1.5 bg-gray-100 rounded-lg font-bold text-center"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Kazanımlar */}
              <section className="space-y-4">
                <div className="flex justify-between items-center border-b pb-2">
                  <h4 className="text-red-500 font-black text-xs uppercase tracking-widest">
                    3. Eksik Kazanım Yönetimi
                  </h4>
                  <button
                    onClick={() =>
                      handleUpdateStudent("missingOutcomes", [
                        ...currentStudent.missingOutcomes,
                        { title: "Yeni Kazanım", success: 0 },
                      ])
                    }
                    className="text-[10px] bg-red-50 text-red-500 px-3 py-1 rounded-md font-bold hover:bg-red-500 hover:text-white transition-all"
                  >
                    + EKLE
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {currentStudent.missingOutcomes.map((outcome, idx) => (
                    <div
                      key={idx}
                      className="flex gap-2 items-center bg-gray-50 p-2 rounded-xl"
                    >
                      <input
                        type="text"
                        value={outcome.title}
                        onChange={(e) =>
                          handleUpdateOutcome(idx, "title", e.target.value)
                        }
                        className="flex-1 p-2 bg-white rounded-lg text-xs"
                      />
                      <input
                        type="number"
                        value={outcome.success}
                        onChange={(e) =>
                          handleUpdateOutcome(idx, "success", e.target.value)
                        }
                        className="w-16 p-2 bg-white rounded-lg text-xs font-black text-center"
                      />
                      <button
                        onClick={() =>
                          handleUpdateStudent(
                            "missingOutcomes",
                            currentStudent.missingOutcomes.filter(
                              (_, i) => i !== idx
                            )
                          )
                        }
                        className="text-gray-300 hover:text-red-500"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <div className="p-6 bg-gray-50 border-t flex justify-end">
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="bg-[#10b981] text-white px-12 py-3 rounded-full font-black shadow-lg hover:bg-[#059669] transition-all transform hover:scale-105 active:scale-95 flex items-center gap-2"
              >
                <Save size={20} /> DEĞİŞİKLİKLERİ KAYDET
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rapor Dokümanı (PDF olarak indirilecek alan) */}
      <div
        id="report-page"
        className="max-w-[210mm] w-[210mm] min-h-[297mm] h-[297mm] mx-auto bg-white shadow-2xl relative overflow-hidden print:shadow-none print:m-0 flex flex-col"
        style={{ backgroundColor: "white" }}
      >
        <div className="h-2 w-full flex shrink-0">
          <div className="h-full w-1/3 bg-[#00afec]"></div>
          <div className="h-full w-1/3 bg-[#202377]"></div>
          <div className="h-full w-1/3 bg-[#fe7a00]"></div>
        </div>

        <header className="px-10 py-8 flex items-center justify-between border-b shrink-0">
          <div className="flex items-center gap-6">
            {/* Logo Alanı */}
            <div className="w-[100px] h-[100px] flex items-center justify-center bg-gray-50 border border-gray-100 rounded-2xl overflow-hidden shadow-inner relative">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt="Okul Logosu"
                  className="w-full h-full object-contain p-2"
                />
              ) : (
                <div className="text-center p-2 opacity-10">
                  <ImageIcon
                    size={30}
                    className="mx-auto mb-1 text-[#202377]"
                  />
                  <span className="text-[8px] font-black">LOGO</span>
                </div>
              )}
            </div>
            <div>
              <h1 className="text-2xl font-black text-[#202377] leading-tight uppercase tracking-tighter">
                ÇEKMEKÖY OKYANUS KOLEJİ
              </h1>
              <h2 className="text-lg font-bold text-[#00afec] uppercase tracking-wide">
                FEN BİLİMLERİ VELİ BİLGİLENDİRME RAPORU
              </h2>
            </div>
          </div>
          <div className="text-right">
            <div className="text-gray-400 text-[10px] font-black tracking-widest uppercase">
              Öğrenci Bilgileri
            </div>
            <div className="text-xl font-bold text-[#202377] uppercase">
              {currentStudent.name}
            </div>
            <div className="text-lg font-semibold text-[#fe7a00]">
              Sınıf: {currentStudent.class}
            </div>
          </div>
        </header>

        <main className="px-10 py-6 space-y-6 flex-1 flex flex-col">
          <section className="shrink-0">
            <div className="flex items-center gap-2 mb-3">
              <Trophy className="text-[#fe7a00]" size={18} />
              <h3 className="text-xs font-black text-[#202377] uppercase tracking-widest">
                Akademik Performans Özeti
              </h3>
            </div>
            <div className="grid grid-cols-4 gap-3">
              <PerformanceCard
                icon={ClipboardCheck}
                label="1. Yazılı Sınav"
                value={currentStudent.writtenScore}
                color="#00afec"
              />
              <PerformanceCard
                icon={Target}
                label="Deneme Ortalaması"
                value={currentStudent.monthlyAvg.toFixed(2)}
                color="#202377"
              />
              <PerformanceCard
                icon={BookOpen}
                label="KKT Başarı"
                value={`%${currentStudent.kktSuccess.toFixed(1)}`}
                color="#fe7a00"
              />
              <PerformanceCard
                icon={GraduationCap}
                label="Ödev Tamamlama"
                value={`%${currentStudent.homeworkCompletion.toFixed(0)}`}
                color="#10b981"
              />
            </div>
          </section>

          <section className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm relative shrink-0">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <FlaskConical className="text-[#00afec]" size={18} />
                <h3 className="text-xs font-black text-[#202377] uppercase tracking-widest">
                  Fen Netleri Gelişim Grafiği
                </h3>
              </div>
              <div className="text-[9px] text-gray-400 font-bold italic uppercase tracking-tighter">
                Ekim - Mart Gelişim Analizi
              </div>
            </div>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={currentStudent.examData}
                  margin={{ top: 20, right: 10, left: -20, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#f1f1f1"
                  />
                  <XAxis
                    dataKey="month"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#9ca3af", fontSize: 10, fontWeight: "bold" }}
                  />
                  <YAxis
                    domain={[0, 20]}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#9ca3af", fontSize: 10 }}
                  />
                  <Tooltip
                    cursor={{ fill: "#f9fafb" }}
                    contentStyle={{
                      borderRadius: "12px",
                      border: "none",
                      boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1)",
                    }}
                  />
                  <ReferenceLine
                    y={currentStudent.monthlyAvg}
                    stroke="#fe7a00"
                    strokeDasharray="3 3"
                    label={{
                      position: "right",
                      value: "Ort",
                      fill: "#fe7a00",
                      fontSize: 9,
                    }}
                  />
                  <Bar dataKey="net" radius={[6, 6, 0, 0]} barSize={40}>
                    <LabelList
                      dataKey="net"
                      position="top"
                      style={{
                        fill: "#374151",
                        fontSize: "10px",
                        fontWeight: "bold",
                      }}
                      formatter={(val) => val.toFixed(2)}
                    />
                    {currentStudent.examData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={VIBRANT_COLORS[index % VIBRANT_COLORS.length]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="bg-[#00afec]/5 p-5 rounded-2xl border-2 border-[#00afec]/20 shrink-0">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Microscope className="text-[#00afec]" size={20} />
                <h3 className="text-sm font-black text-[#202377] uppercase tracking-widest">
                  Öğretmen Görüşü & Veli Bilgilendirme
                </h3>
              </div>
              <div
                className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase text-white shadow-md ${
                  currentStudent.performanceLevel === "Mükemmel" ||
                  currentStudent.performanceLevel === "Çok İyi"
                    ? "bg-green-500"
                    : currentStudent.performanceLevel === "Acil Destek Gerekli"
                    ? "bg-red-500"
                    : "bg-[#fe7a00]"
                }`}
              >
                {currentStudent.performanceLevel}
              </div>
            </div>
            <p className="text-sm text-gray-800 leading-relaxed font-medium italic bg-white/80 p-4 rounded-xl shadow-inner">
              "{currentStudent.parentComment}"
            </p>
          </section>

          <div className="grid grid-cols-2 gap-6 flex-1 overflow-hidden">
            <section className="space-y-3 flex flex-col h-full">
              <div className="flex items-center gap-2 shrink-0">
                <Target className="text-red-500" size={18} />
                <h3 className="text-xs font-black text-[#202377] uppercase tracking-widest">
                  Eksik Kazanımlar
                </h3>
              </div>
              <div className="space-y-2 overflow-y-auto max-h-[190px] custom-scrollbar pr-2 flex-1">
                {currentStudent.missingOutcomes.map((outcome, idx) => (
                  <div
                    key={idx}
                    className="bg-gray-50 p-2.5 rounded-lg border-l-4 border-[#fe7a00] mb-2 shadow-sm"
                  >
                    <div className="text-[9px] text-gray-700 font-bold leading-tight mb-1">
                      {outcome.title}
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-gray-200 h-1.5 rounded-full overflow-hidden">
                        <div
                          className="bg-[#fe7a00] h-full transition-all"
                          style={{ width: `${outcome.success}%` }}
                        ></div>
                      </div>
                      <span className="text-[9px] font-black text-[#fe7a00] whitespace-nowrap">
                        %{outcome.success.toFixed(0)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-3 flex flex-col h-full">
              <div className="flex items-center gap-2 shrink-0">
                <Compass className="text-[#fe7a00]" size={18} />
                <h3 className="text-xs font-black text-[#202377] uppercase tracking-widest">
                  Başarı Yol Haritası
                </h3>
              </div>
              <div className="bg-[#202377] p-5 rounded-xl text-white space-y-4 shadow-inner flex-1 overflow-y-auto custom-scrollbar">
                {currentStudent.roadmap.map((step, idx) => (
                  <div key={idx} className="flex gap-3 items-start">
                    <div className="w-5 h-5 bg-white/20 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 mt-0.5">
                      {idx + 1}
                    </div>
                    <p className="text-[11px] leading-snug font-medium text-blue-50">
                      {step}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Öğretmen İmza Alanı */}
          <div className="flex justify-end pr-2 pt-2 shrink-0">
            <div className="text-center border-t border-gray-400 pt-1 w-40">
              <div className="text-[9px] font-black text-[#202377] uppercase tracking-wider">
                FEN BİLİMLERİ ÖĞRETMENİ
              </div>
              <div className="h-6"></div>
            </div>
          </div>
        </main>

        <footer className="w-full px-10 py-4 bg-gray-50 border-t flex justify-between items-center text-[9px] text-gray-400 font-black uppercase tracking-widest shrink-0">
          <div>© 2026 ÇEKMEKÖY OKYANUS KOLEJİ</div>
          <div className="flex gap-6">
            <span>www.okyanuskoleji.k12.tr</span>
            <span>FEN BİLİMLERİ ZÜMRESİ</span>
          </div>
        </footer>
      </div>

      <style>{`
        .animate-spin-slow { animation: spin 8s linear infinite; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .custom-scrollbar::-webkit-scrollbar { width: 5px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
        @media print {
          body { background: white !important; padding: 0 !important; }
          .print\\:hidden { display: none !important; }
          #report-page { box-shadow: none !important; margin: 0 !important; width: 210mm !important; height: 297mm !important; }
        }
      `}</style>
    </div>
  );
};

export default App;
