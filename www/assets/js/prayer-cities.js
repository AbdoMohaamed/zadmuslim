window.ZadPrayerCities = {
    // المملكة العربية السعودية (طريقة أم القرى: method 4)
    Riyadh: { city: "Riyadh", country: "Saudi Arabia", method: 4, lat: 24.7136, lng: 46.6753 },
    Makkah: { city: "Makkah", country: "Saudi Arabia", method: 4, lat: 21.3891, lng: 39.8579 },
    Madinah: { city: "Medina", country: "Saudi Arabia", method: 4, lat: 24.5247, lng: 39.5692 },
    Jeddah: { city: "Jeddah", country: "Saudi Arabia", method: 4, lat: 21.4858, lng: 39.1925 },
    Dammam: { city: "Dammam", country: "Saudi Arabia", method: 4, lat: 26.4207, lng: 50.0888 },

    // جمهورية مصر العربية (الهيئة المصرية العامة للمساحة: method 5)
    Cairo: { city: "Cairo", country: "Egypt", method: 5, lat: 30.0444, lng: 31.2357 },
    Alexandria: { city: "Alexandria", country: "Egypt", method: 5, lat: 31.2001, lng: 29.9187 },
    Giza: { city: "Giza", country: "Egypt", method: 5, lat: 30.0131, lng: 31.2089 },
    Mansoura: { city: "Mansoura", country: "Egypt", method: 5, lat: 31.0409, lng: 31.3785 },
    Tanta: { city: "Tanta", country: "Egypt", method: 5, lat: 30.7865, lng: 31.0004 },
    Zagazig: { city: "Zagazig", country: "Egypt", method: 5, lat: 30.5877, lng: 31.5020 },
    Assiut: { city: "Assiut", country: "Egypt", method: 5, lat: 27.1809, lng: 31.1837 },

    // العواصم والمدن الإسلامية
    Jerusalem: { city: "Jerusalem", country: "Palestine", method: 3, lat: 31.7683, lng: 35.2137 },
    Dubai: { city: "Dubai", country: "United Arab Emirates", method: 16, lat: 25.2048, lng: 55.2708 },
    Kuwait: { city: "Kuwait", country: "Kuwait", method: 9, lat: 29.3759, lng: 47.9774 },
    Doha: { city: "Doha", country: "Qatar", method: 10, lat: 25.2854, lng: 51.5310 },
    Amman: { city: "Amman", country: "Jordan", method: 3, lat: 31.9454, lng: 35.9284 },
    "Abu Dhabi": { city: "Abu Dhabi", country: "United Arab Emirates", method: 16, lat: 24.4539, lng: 54.3773 },
    "Beirut": { city: "Beirut", country: "Lebanon", method: 3, lat: 33.8938, lng: 35.5018 },
    "Baghdad": { city: "Baghdad", country: "Iraq", method: 3, lat: 33.3152, lng: 44.3661 },
    "Damascus": { city: "Damascus", country: "Syria", method: 3, lat: 33.5138, lng: 36.2765 },
    "Muscat": { city: "Muscat", country: "Oman", method: 8, lat: 23.5880, lng: 58.3829 },
    "Manama": { city: "Manama", country: "Bahrain", method: 8, lat: 26.2285, lng: 50.5860 },
    "Tunis": { city: "Tunis", country: "Tunisia", method: 3, lat: 36.8065, lng: 10.1815 },
    "Algiers": { city: "Algiers", country: "Algeria", method: 3, lat: 36.7538, lng: 3.0588 },
    "Rabat": { city: "Rabat", country: "Morocco", method: 3, lat: 34.0209, lng: -6.8416 },
    "Tripoli": { city: "Tripoli", country: "Libya", method: 3, lat: 32.8872, lng: 13.1913 },
    "Khartoum": { city: "Khartoum", country: "Sudan", method: 3, lat: 15.5007, lng: 32.5599 },
    "London": { city: "London", country: "United Kingdom", method: 3, lat: 51.5072, lng: -0.1276 },
    "Paris": { city: "Paris", country: "France", method: 3, lat: 48.8566, lng: 2.3522 },
    "New York": { city: "New York", country: "United States", method: 2, lat: 40.7128, lng: -74.0060 },
    "Istanbul": { city: "Istanbul", country: "Turkey", method: 13, lat: 41.0082, lng: 28.9784 }
};
const prayerCountryZones = {
    'Saudi Arabia': 'Asia/Riyadh', Egypt: 'Africa/Cairo', Palestine: 'Asia/Jerusalem',
    'United Arab Emirates': 'Asia/Dubai', Kuwait: 'Asia/Kuwait', Qatar: 'Asia/Qatar',
    Jordan: 'Asia/Amman', Lebanon: 'Asia/Beirut', Iraq: 'Asia/Baghdad', Syria: 'Asia/Damascus',
    Oman: 'Asia/Muscat', Bahrain: 'Asia/Bahrain', Tunisia: 'Africa/Tunis', Algeria: 'Africa/Algiers',
    Morocco: 'Africa/Casablanca', Libya: 'Africa/Tripoli', Sudan: 'Africa/Khartoum',
    'United Kingdom': 'Europe/London', France: 'Europe/Paris', Turkey: 'Europe/Istanbul'
};
for (const config of Object.values(window.ZadPrayerCities)) {
    config.timeZone = config.city === 'New York' ? 'America/New_York' : prayerCountryZones[config.country];
}
Object.entries({"Cairo":"القاهرة (مصر)","Alexandria":"الإسكندرية (مصر)","Giza":"الجيزة (مصر)","Mansoura":"المنصورة (مصر)","Tanta":"طنطا (مصر)","Zagazig":"الزقازيق (مصر)","Assiut":"أسيوط (مصر)","Riyadh":"الرياض (السعودية)","Makkah":"مكة المكرمة (السعودية)","Madinah":"المدينة المنورة (السعودية)","Jeddah":"جدة (السعودية)","Dammam":"الدمام (السعودية)","Dubai":"دبي (الإمارات)","Abu Dhabi":"أبو ظبي (الإمارات)","Kuwait":"الكويت","Doha":"الدوحة (قطر)","Amman":"عمان (الأردن)","Beirut":"بيروت (لبنان)","Baghdad":"بغداد (العراق)","Damascus":"دمشق (سوريا)","Jerusalem":"القدس الشريف (فلسطين)","Muscat":"مسقط (عمان)","Manama":"المنامة (البحرين)","Tunis":"تونس","Algiers":"الجزائر","Rabat":"الرباط (المغرب)","Tripoli":"طرابلس (ليبيا)","Khartoum":"الخرطوم (السودان)","London":"لندن (بريطانيا)","Paris":"باريس (فرنسا)","New York":"نيويورك (أمريكا)","Istanbul":"إسطنبول (تركيا)"}).forEach(([key, label]) => { if (window.ZadPrayerCities[key]) window.ZadPrayerCities[key].label = label; });
