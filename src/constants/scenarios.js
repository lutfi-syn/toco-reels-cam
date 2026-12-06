export const SCENARIOS = {
  daire: {
    title: 'Daire Çekimi',
    subtitle: '9:16 Reels • 6 Adım',
    steps: [
      { id: '01_Giris', title: '1. Kapı Açılışı & Antre', duration: 3, arrow: 'FORWARD', tip: 'Kapıyı açarak sabit hızla içeri yürü. Telefonu göğüs hizasında dik tut.' },
      { id: '02_Salon', title: '2. Salon Geniş Açı', duration: 4, arrow: 'PAN_RIGHT', tip: 'Kapı köşesinden pencereye doğru yavaşça sağa tara. Dikey çizgileri koru.' },
      { id: '03_Mutfak', title: '3. Mutfak Detay & Genel', duration: 3, arrow: 'PAN_LEFT', tip: 'Tezgah ve dolapları göstermek için sağdan sola yumuşak geçiş yap.' },
      { id: '04_YatakOdasi', title: '4. Ebeveyn Yatak Odası', duration: 3, arrow: 'FORWARD', tip: 'Odaya girerken pencere ışığını arkana alma, yan açıdan ilerle.' },
      { id: '05_Banyo', title: '5. Banyo & Vitrin', duration: 2, arrow: 'TILT_UP', tip: 'Aşağıdan yukarıya doğru duşakabin ve lavabo detayını göster.' },
      { id: '06_Balkon', title: '6. Balkon & Manzara', duration: 4, arrow: 'PAN_RIGHT', tip: 'Balkon kapısından çıkıp manzarayı geniş açıyla soldan sağa tara.' },
    ]
  },
  villa: {
    title: 'Villa Çekimi',
    subtitle: '9:16 Reels • 6 Adım',
    steps: [
      { id: '01_DisCephe', title: '1. Dış Cephe & Giriş', duration: 4, arrow: 'TILT_UP', tip: 'Bahçe kapısından villaya bakarak aşağıdan çatıya doğru yüksel.' },
      { id: '02_HavuzBahce', title: '2. Havuz & Veranda', duration: 4, arrow: 'BACKWARD', tip: 'Havuzu ve verandayı tam kadraja almak için yavaşça geri adım at.' },
      { id: '03_SalonMutfak', title: '3. Salon & Açık Mutfak', duration: 4, arrow: 'PAN_RIGHT', tip: 'Tavan yüksekliğini vurgulayarak soldan sağa geniş pan yap.' },
      { id: '04_Merdiven', title: '4. Üst Kat Geçişi', duration: 3, arrow: 'FORWARD', tip: 'Merdivenlerden çıkarken sarsıntıyı azaltıp üst hole bağlan.' },
      { id: '05_EbeveynSuit', title: '5. Ebeveyn Süit & Giyinme', duration: 3, arrow: 'PAN_LEFT', tip: 'Oda derinliğini göstermek için köşeden merkeze dön.' },
      { id: '06_Teras', title: '6. Teras & Çevre', duration: 4, arrow: 'PAN_RIGHT', tip: 'Teras korkuluğundan manzaraya doğru kesintisiz geçiş yap.' },
    ]
  },
  arsa: {
    title: 'Arsa Çekimi',
    subtitle: '9:16 Reels • 4 Adım',
    steps: [
      { id: '01_YolCephesi', title: '1. Yol Cephesi & Giriş', duration: 4, arrow: 'PAN_RIGHT', tip: 'Kadastro yolunu ve arsanın başlangıç sınırını göster.' },
      { id: '02_ParselDerinlik', title: '2. Parsel Derinliği', duration: 4, arrow: 'FORWARD', tip: 'Arsa içine doğru yürüyerek eğimi ve zemin yapısını kaydet.' },
      { id: '03_CevreYapilasma', title: '3. Çevre & Konum', duration: 4, arrow: 'PAN_LEFT', tip: 'Yakın çevredeki yapıları ve ulaşım aksını tek hamlede tara.' },
      { id: '04_ManzaraUfuk', title: '4. Manzara & Ufuk Hattı', duration: 4, arrow: 'PAN_RIGHT', tip: 'Ufuk çizgisini ekranın üst 1/3 çizgisine hizalayarak manzarayı al.' },
    ]
  },
  isyeri: {
    title: 'İş Yeri / Dükkan',
    subtitle: '9:16 Reels • 4 Adım',
    steps: [
      { id: '01_CaddeVitrin', title: '1. Cadde & Vitrin Cephesi', duration: 3, arrow: 'FORWARD', tip: 'Kaldırımdan vitrine ve giriş kapısına doğru akıcı şekilde yaklaş.' },
      { id: '02_AnaAlan', title: '2. Ana Kullanım Alanı', duration: 4, arrow: 'PAN_RIGHT', tip: 'Giriş kapısından iç mekanın tamamını ve tavan yüksekliğini tara.' },
      { id: '03_ArkaBolum', title: '3. Depo / Mutfak / Ofis', duration: 3, arrow: 'PAN_LEFT', tip: 'Arka kullanım alanlarını hızlı ve net bir geçişle göster.' },
      { id: '04_CikisBakisi', title: '4. İçeriden Cadde Bakışı', duration: 3, arrow: 'BACKWARD', tip: 'İçeriden dışarıya bakarak dükkanın cephe ferahlığını vurgula.' },
    ]
  }
};
