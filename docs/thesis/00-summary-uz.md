# QISQA MAZMUN (REFERAT)

> Qoralama v1 (2026-11-16). Majburiy ilova. Tartib Polozhenie §3.2.3 bo'yicha. Yakuniy tahrirda hajm
> qatorini to'ldiring. Kalit so'zlar alifbo tartibida.

**Tushuntirish xatining hajmi:** PAGES_TOTAL bet, 8 ta rasm, 22 ta jadval, 3 ta ilova, 58 ta manba.

**Tadqiqot obyekti.** Bank amaliyotlarida tranzaksiyalarni qayta ishlashda hodisalarni hosil qilish:
Oracle bazasidagi biznes tranzaksiya holatining o'zgarishi qanday qilib ishonchli hodisaga aylanadi va
hodisalar jurnali biznes jarayonida vaqt qayerda yo'qolayotganini qanday ko'rsatadi.

**Maqsad va vazifalar.** Maqsad: biznes cheklovlariga ko'ra Oracle asosidagi bank tranzaksiyalari uchun
hodisa yig'ish usulini tanlash va tekshirish hamda sintetik kredit jarayonida to'liq bosqich hodisalari
jurnali navbat vaqtini ish vaqtidan qanday ajratishini ko'rsatish. Vazifalar: adabiyotni ko'rib chiqish va
bo'shliqni aniqlash; biznes cheklovlaridan mezonlarni olish; bitta yuklamada to'rtta usulni amalga oshirish;
asosiy haqiqat (ground truth) bilan solishtirish va xatoliklarni kiritishga ega takrorlanadigan stend
qurish; usullarni baholab, qaror jadvalini hosil qilish; hodisalar jurnalini sintetik kredit jarayoniga
qo'llash.

**Usullar, dasturiy va texnik vositalar.** Har bir rejim uchun besh marta navbatlashtirilgan takrorlash
bilan nazoratli tajribalar; biznes tranzaksiya ichida yozilgan nazorat jadvali bilan solishtirish; aniq
permutatsion testlar va bir tomonlama yuqori chegaralar; sakkizta xatolik kiritish holati; bootstrap
oralig'i bilan regressiya; bosqich vaqt belgilarining intervallar tahlili. Oracle AI Database 26ai Free,
Apache Kafka 4.1 (uchta broker), Debezium 3.5.2, Java 21 va Spring Boot, k6, Python, Docker.

**Natijalar va ilmiy yangilik elementlari.** 175 ta arxivlangan tajriba (taxminan 720 000 holat o'tishi).
Hodisani yetkazishning median kechikishi: trigger va AQ 6 ms, outbox 128 ms, CDC 3 362 ms, gibrid
3 186 ms; redo oshishi +171,4 %, +110,4 %, +0,7 % (ahamiyatsiz) va +84,0 %. Ilovani chetlab o'tgan
yozuvchini outbox va gibrid o'tkazib yubordi (69,0 %), trigger va CDC to'liq qamrab oldi. Triggerdagi
nosozlik test to'lov so'rovlarining 40,0 % ini muvaffaqiyatsiz qildi. CDC xarajati u o'qiydigan redo
hajmi bilan o'sadi (har 1 GB tashlab yuborilgan redo uchun 13,0 CPU-soniya). Bitta CDC tajribasida
sonlar mos kelib, xabarlarning uchdan ikki qismi bo'sh bo'ldi. Uchta xatolik bashorati rad etildi, bitta
da'vo qaytarib olindi. Qaror jadvali cheklovlarni usulga bog'laydi.

**Xarakteristikalar va ko'rsatkichlar.** To'rt usul uchun amalga oshirish hajmi 591, 468, 175 va 253 qator
kod; qo'shilgan bog'liqliklar 0–2; CDC varianti ilovani o'zgartirishni talab qilmaydi.

**Joriy etish.** Tizim takrorlanadigan tajriba stendi, sozlamalar va stend sifatida amalga oshirilgan;
ishlab chiqarishga joriy etilmagan.

**Boshqa tadqiqotlar bilan bog'liqlik.** Ish kuzatuvchanlik mexanizmlarining xarajatini o'lchaydigan
tadqiqotlarga tayanadi va funksionallik hamda o'tkazuvchanlikni keltiradigan CDC tadqiqotlarini to'ldiradi.

**Qo'llanish sohasi va tavsiyalar.** Eski yozuvchilari bor bank tizimlari uchun hodisa yig'ish usulini
tanlash; kredit arizalari kabi biznes jarayonlarining bosqich hodisalari jurnalini tahlil qilish. Yozuvchilar
ilovani chetlab o'tsa CDC yoki trigger; barcha yozuvchilarni o'zgartirish mumkin bo'lsa gibrid; 100 ms dan
tez yetkazish kerak bo'lsa trigger (mavjudlik bog'liqligini qabul qilgan holda).

**Ahamiyati.** Hodisa yig'ish usulini tanlash uchun o'lchangan va rad etilishi mumkin bo'lgan asos hamda
biznes jarayonida kutish vaqtini aniqlash usuli.

**Xulosalar va keyingi tadqiqotlar.** Natijalar bitta nusxali tizimdagi nisbiy taqqoslashlar; yuklama va
kredit jarayoni sintetik; biznesni yaxshilash sinalmagan. Keyingi ishlar: o'tkazuvchanlik chegarasi,
xavfsizlik xarajati, uzoqroq uzilishlar, boshqa bazalar, ruxsat etilgan real jarayon ma'lumotlariga
qo'llash va navbat bo'yicha aralashuvni sinash.

**Kalit so'zlar:** biznes jarayonlarini tahlil qilish; Debezium; hodisalarga asoslangan kuzatuvchanlik;
mavjudlik bog'liqligi; Oracle; o'zgarishlarni qayd etish (change data capture); tranzaksion outbox;
xatoliklarni kiritish.

---

**Mustaqillik va nashr to'g'risida bayonot (alohida varaq).** Ushbu magistrlik malakaviy ishi mustaqil
bajarilganini tasdiqlayman. Sun'iy intellektga asoslangan dasturlash yordamchisi (Claude Code) yordamchi
vosita sifatida dasturni amalga oshirish, tajribalarni avtomatlashtirish, tahlil skriptlari va hujjatlar,
jumladan ushbu ish matni qoralamasini tayyorlashda ishlatilgan. Muammoning qo'yilishi, tajriba dizayni,
nimani o'lchash va natijani qanday talqin qilish bo'yicha qarorlar hamda xulosalar o'zimniki; barcha natijalar
va yakuniy matn men tomonimdan tekshirilgan. Ishni ochiq elektron arxivda e'lon qilishga roziman.

Oybek Ustemirov      Sana: ___________   Imzo: ___________
