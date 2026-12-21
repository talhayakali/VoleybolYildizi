"use strict";
/* =====================================================================
   GERÇEK KULÜPLER VE KADROLAR – 2026–27 sezonu (21.12.2026'da toplandı)
   Kaynaklar: TVF (tvf.org.tr), tr/en Wikipedia kulüp sayfaları, galatasaray.org, tauronliga.pl, tauronligakobiet.pl,
   legavolley.it, legavolleyfemminile.it, cbv.com.br, svleague.jp. Her takımın kaynağı başlık satırında.
   Uydurma yok: kadrosu yayımlanmamış kulüplerde (Türkiye 1. ve 2. Lig) oyuncular yalnız forma numarasıyla gösterilir.
   Oyunda kulüpler kısaltılmış adla, oyuncular "Ad S." biçiminde görünür. Oyuncunun kendisi (kariyer karakteri) özeldir.
   Biçim:  @lig|K/E|KISA AD|tam ad|kaynak      sonra oyuncu satırları:  Ad Soyad|S/OH/MB/OPP/L|forma|doğum yılı
   Lig sırası: aynı ligin 8 kulübü, LEAGUES[lig].teams sırasıyla (güç ve maaş o sıradan gelir).
   ===================================================================== */
const GERCEK_VERI=`
@tr|K|ARAS KAR|Aras Kargo|tr.wikipedia.org/wiki/Aras_Kargo_(kadın_voleybol_takımı)
İrem Çor|S|-|1996
Lila Şengün|S|-|2002
Mártha Anthoúli|OPP|-|2004
Defne Başyolcu|OPP|-|2006
Ana Kalandadze|OH|-|1998
Ana Karina Olaya|OH|-|2002
MacKenzie May|OH|-|1999
Hazal Selin Uygur|MB|-|1992
Bengisu Aygün|MB|-|2004
Beliz Başkır|MB|-|1998
Ceren Nur Domaç|MB|-|1999
Dilek Kınık|L|-|1995
Sude Taşbaş|L|-|2002
@tr|K|VAKIFBAN|VakıfBank|tr.wikipedia.org/wiki/VakıfBank_SK
Héléna Cazaute|OH|1|-
Cansu Özbay|S|3|-
Berka Buse Özden|MB|6|-
Aylin Uysalcan|OH|7|-
Eylül Yatgın|L|10|-
Naz Aydemir Akyol|S|11|-
Aleksandra Jegdić|L|14|-
Deniz Uyanık|MB|15|-
Aylin Sarıoğlu Acar|L|16|-
Zehra Güneş|MB|18|-
Tijana Bošković|OPP|19|-
Vanja Ivanović|OH|22|-
Marina Markova|OH|23|-
Katarina Dangubić|OH|24|-
Monika Brancuská|OPP|25|-
Emily Maglio|MB|91|-
@tr|K|FENERBAH|Fenerbahçe Medicana|en.wikipedia.org/wiki/Fenerbahçe_Women's_Volleyball
Gizem Örge|L|1|1993
Brenda Castillo|L|5|1992
Kübra Akman|MB|6|1994
Hande Baladın|OH|7|1997
Alessia Orro|S|8|1998
Arina Fedorovtseva|OH|10|2004
Chiaka Ogbogu|MB|11|1995
Ana Cristina de Souza|OH|12|2004
Eda Erdem Dündar|MB|14|1987
Arelya Karasoy Koçaş|S|15|1996
Saliha Şahin|OH|16|1998
Melis Özengin|OPP|23|2009
Melissa Vargas|OPP|44|1999
Sinead Jack|MB|88|1993
@tr|K|ECZACIBA|Eczacıbaşı|tr.wikipedia.org/wiki/Eczacıbaşı_(kadın_voleybol_takımı)
Simge Aköz|L|2|1991
Selin Adalı|L|3|2003
Mayu Ishikawa|OH|4|2000
Dilay Özdemir|S|6|2005
Aslı Kalaç|MB|8|1995
Ezel Balık|MB|9|2009
Yaprak Erkek|OH|10|2001
Elif Şahin|S|12|2001
Dana Rettke|MB|14|1999
Aleksandra Uzelac|OH|15|2004
Ekaterina Antropova|OPP|17|2003
İva Dudova|OPP|20|2006
Camilla Weitzel|MB|21|2000
Karmen Aksoy|MB|44|2003
Ebrar Karakurt|OH|99|2000
@tr|K|GALATASA|Galatasaray|tr.wikipedia.org/wiki/Galatasaray_(kadın_voleybol_takımı)
Gizem Çerağ Düzeltir|L|1|1996
İlkin Aydın|OH|2|2000
Eylül Karadaş|S|3|2001
Ege Melisa Bükmen|OH|4|2004
Ayça Aykaç|L|5|1996
Wang Yuanyuan|MB|7|1997
Yasemin Güveli|MB|8|1999
Britt Bongaerts|S|12|1996
Janset Cemre Erkul|MB|13|1997
Aleksia Karutasu|OPP|14|2003
Myriam Sylla|OH|17|1995
Vita Akimova|OPP|22|2002
İlayda Uçak|MB|28|2002
@tr|K|TÜRK HAVA|Türk Hava Yolları|tr.wikipedia.org/wiki/Türk_Hava_Yolları_(kadın_voleybol_takımı)
Sıla Çalışkan|S|17|1996
Nazlı Eda Kafkas|S|10|2001
Anna Lazareva|OPP|7|1997
Evá Zatkovič|OPP|8|2001
Derya Cebecioğlu|OH|11|2000
Nika Daalderop|OH|19|1998
Alice Degradi|OH|2|1996
Bahar Akbay|MB|21|1998
Beyza Arıcı|MB|13|1995
Indy Baijens|MB|16|2001
Melis Yılmaz|L|1|1997
Buse Kara|L|5|1998
@tr|K|ZEREN SP|Zeren Spor|tr.wikipedia.org/wiki/Zeren_SK
Aslıhan Kılıç|S|11|1998
Hilal Kocakara|S|18|2002
Anna Nicoletti|OPP|16|1996
Adhuoljok Malual|OPP|32|2000
Yekaterina Pipunırova|OH|2|2000
Fatma Şekerci|OH|7|1990
Sarah Franklin|OH|13|2002
Merve Biçer|OH|17|1997
Anna Dodson|MB|1|2001
Dicle Nur Babat|MB|8|1992
Ayçin Akyol|MB|10|1999
Seher Aksoy|MB|23|2003
Özlem Alkan|L|5|1997
Ceren Önal|L|14|1991
@tr|K|NİLÜFER BLD|Nilüfer Belediyespor|tr.wikipedia.org/wiki/Nilüfer_Belediyespor_(kadın_voleybol_takımı)
Buse Ünal|S|8|1997
Nisa Nur Yılmaz|S|16|2006
Yaasmeen Bedart-Ghani|OPP|5|1996
Nina Čajić|OH|1|2001
Zuzanna Górecka|OH|18|2000
Ecenur Aksoy|MB|4|1997
Begüm Kaçmaz|MB|10|2007
Merve İzbilir|L|3|1997
Helin Kayıkçı|L|2|2005
@tr|E|ALANYA BLD|ON Hotels Alanya Belediyespor|tr.wikipedia.org/wiki/Alanya_Belediyespor_(erkek_voleybol_takımı)
Ulaş Onur Topbaşlı|S|8|2001
Vitaliy Shchytkov|S|15|1991
Mustafa Selçuk Uyar|OPP|23|2001
Miguel Gutiérrez Suárez|OPP|24|1997
Ahmetcan Büyükgöz|OH|4|2000
Onur Günaydı|OH|7|2002
Enes Atlı|OH|9|1996
Nazar Hetman|OH|28|2003
Yiğit Yıldız|MB|10|2003
Abdulsamet Sineren|MB|14|2002
Emir Kaan Öztürk|MB|22|2000
Yusuf Bakır|MB|60|2003
Hamza İsmail Yılmazçelik|L|12|2010
Zeka Çağatay Kır|L|18|2002
@tr|E|HALKBAN|Halkbank|tr.wikipedia.org/wiki/Halkbank_(erkek_voleybol_takımı)
Matey Kaziyski|OH|1|1984
Ömercan Burak Karahan|S|2|2007
Sam Deroo|OH|3|1992
Ahmet Samet Baltacı|MB|4|1999
Ertuğrul Gazi Metin|MB|6|1996
Volkan Döne|L|8|1987
Halit Kurtuluş|MB|10|2002
Umut Özdemir|L|11|1997
Berat Batın Mergen|MB|12|2006
Denislav Bardarov|OH|15|2003
Murat Yenipazar|S|17|1993
Darlan Souza|OPP|18|2002
Alejandro Rodríguez Fuentes|OPP|19|2002
Jeffrey Jendryk|MB|21|1995
Yiğit Hamza Aslan|OH|23|2005
@tr|E|ZİRAAT BK|Ziraat Bankkart|tr.wikipedia.org/wiki/Ziraat_Bankası_(erkek_voleybol_takımı)
Ahmet Karataş|L|1|1991
Hilmi Şahin|S|3|2003
Yacine Louati|OH|4|1992
Benjamin Toniutti|S|6|1989
Vahit Emre Savaş|MB|7|1995
Erhan Hamarat|OPP|9|2001
Ahmet Tümer|MB|10|2001
Yūki Ishikawa|OH|11|1995
Burakhan Tosun|MB|12|1998
Yuriy Gladyr|MB|13|1984
Nimir Abdel-Aziz|OPP|14|1992
Eray Kursav|OH|15|2002
Oğuzhan Emir Oğuz|OPP|16|2002
Trévor Clévenot|OH|17|1994
Berkay Bayraktar|L|19|1998
Efe Bayram|OH|20|2002
@tr|E|FENERBAH|Fenerbahçe Medicana|tr.wikipedia.org/wiki/Fenerbahçe_(erkek_voleybol_takımı)
Mehmet Buğra Akarsu|S|2|2007
Fernando Gil Kreling|S|14|1996
Muhammet Kaya|S|17|1995
Kaan Gürbüz|OPP|1|2001
Adis Lagumdzija|OPP|12|1999
Mirza Lagumdzija|OH|7|2001
Burutay Subaşı|OH|8|1990
Emir Aslan Güner|OH|19|2006
Matthew Anderson|OH|22|1987
Mert Matić|MB|5|1995
Barthélémy Chinenyeze|MB|9|1998
Bedirhan Bülbül|MB|10|1999
Mert Cuci|MB|15|2005
Beytullah Hatipoğlu|L|11|1992
Recep Çınar Yağlı|L|18|2007
Caner Dengin|L|21|1987
@tr|E|GALATASA|Galatasaray Madeş Mobilya|galatasaray.org/pl/erkek-voleybol-takim-kadrosu/20
Yiğit Savaş Kaplan|MB|1|-
Abdulsamet Yalçın|L|4|-
Cafer Kirkit|OH|5|-
Gökçen Yüksel|OH|6|-
Micah Ma'a|S|7|-
Jean Patry|OPP|9|-
Fatih Yörümez|L|11|-
Özgür Benzer|S|12|-
Stephen Maar|OH|13|-
Faik Samed Güneş|MB|14|-
Doğukan Ulu|MB|17|-
Roamy Alonso|MB|21|-
Emir Pınar|MB|22|-
Emirhan Özçelik|OH|26|-
Can Koç|OPP|77|-
Efe Mandıracı|OH|99|-
@tr|E|ONİKİŞUBAT|AKEDAŞ Onikişubat Belediyespor|tr.wikipedia.org/wiki/Onikişubat_Belediyespor
Necmi Tokatlıoğlu|OPP|1|2001
Ali İhsan Heper|L|3|1999
Atakan Topal|MB|4|2000
Burak Çevik|L|5|1997
Oğuzhan Doğruluk|OH|8|1998
Hacı Şahin|MB|9|2000
Arda Bostan|S|10|2002
Ozan Çam|L|11|-
Djalma Moreira|OH|12|1992
Gabriel José da Silva Cândido|OPP|13|1996
Hakan Polat|MB|14|1989
Yusuf Ali Angun|MB|15|2004
Hugo Hamacher|OH|18|1991
Julio Alberto Gómez Gálvez|S|33|1999
Mehmet Hacıoğlu|OH|99|1995
@tr|E|SPOR TOT|Spor Toto|tr.wikipedia.org/wiki/Spor_Toto_(erkek_voleybol_takımı)
Ulaş Kıyak|S|1|1981
Melih Sıratça|OH|3|1996
Hasan Yeşilbudak|L|5|1984
Kaan Bülbül|MB|6|2001
Orçun Ergün|S|7|1992
İzzet Ünver|OH|8|1992
Hakkı Çapkınoğlu|MB|9|1990
Mustafa Koç|MB|10|1992
Lukáš Vašina|OH|11|1999
Tarık Erginay|S|14|2008
Oreol Camejo|OH|15|1986
Mehmet Ege Biber|OH|19|2007
Yunus Emre Tayaz|MB|20|1998
Muhammet Aray|L|34|2003
Jesús Herrera Jaime|OPP|74|1995
Rareș Ionuț Bălean|OH|77|1997
@tr|E|SUNGURLU|Sungurlu Belediyespor|tr.wikipedia.org/wiki/Sungurlu_Belediyespor
Gökhan Çatal|S|1|1990
Ümit Demir|L|4|1996
Osmany Uriarte|OH|5|1995
Eren Kanlı|OH|6|1999
Oğulcan Yatgın|S|8|1997
Oskar Alve Espeland|OH|9|2001
Kaloyan Balabanov|OH|10|1998
Fatih Eren Uğur|MB|12|1990
Oğuzhan Karasu|MB|13|1995
Mehmet Rıfat Kantarcıoğlu|OPP|17|1997
Ahmet Kaan Karacıl|MB|19|2003
Eneshan Can|MB|20|1998
Serkan Koçak|L|23|1994
Kyle Ensing|OPP|50|1997
Kemal Kayhan|MB|61|1983
@tr1|K|AYDIN BŞB|Aydın Büyükşehir Belediye Spor|tvf.org.tr/lig/kadinlar-1-ligi
@tr1|K|BAHÇELİEV|Bahçelievler Belediye Spor|tvf.org.tr/lig/kadinlar-1-ligi
@tr1|K|DENİZLİ BŞB|Denizli Büyükşehir Belediye Spor|tvf.org.tr/lig/kadinlar-1-ligi
@tr1|K|KARŞIYAKA|Karşıyaka|tvf.org.tr/lig/kadinlar-1-ligi
@tr1|K|ECZACIBA-2|Eczacıbaşı (1. Lig takımı)|tvf.org.tr/lig/kadinlar-1-ligi
@tr1|K|İBB SPOR|İBB Spor Kulübü|tvf.org.tr/lig/kadinlar-1-ligi
@tr1|K|YEŞİLYURT|Yeşilyurt|tvf.org.tr/lig/kadinlar-1-ligi
@tr1|K|BERGAMA BLD|Ateş Wind Power Bergama Belediyesi Spor|tvf.org.tr/lig/kadinlar-1-ligi
@tr1|E|ARKAS SP|Arkas Spor|tvf.org.tr/lig/erkekler-1-ligi
@tr1|E|NİKSAR BLD|Niksar Belediye Spor|tvf.org.tr/lig/erkekler-1-ligi
@tr1|E|KARAPINAR|Karapınar Anadolu Leoparları|tvf.org.tr/lig/erkekler-1-ligi
@tr1|E|ŞANLIURFA|Şanlıurfa Büyükşehir Belediye Spor|tvf.org.tr/lig/erkekler-1-ligi
@tr1|E|DÜZCE BLD|Düzce Belediyesi Spor Akademi|tvf.org.tr/lig/erkekler-1-ligi
@tr1|E|MELİKGAZİ|Melikgazi Belediye Spor|tvf.org.tr/lig/erkekler-1-ligi
@tr1|E|ŞİRAN AKD|Ünsal Group Şiran Akademi|tvf.org.tr/lig/erkekler-1-ligi
@tr1|E|KİLİS GENÇ|Kilis Gençlik|tvf.org.tr/lig/erkekler-1-ligi
@tr2|K|BJK KABATAŞ|Beşiktaş BJK Kabataş Vakfı Okulları|tvf.org.tr/lig/kadinlar-2-ligi
@tr2|K|THY-2|Türk Hava Yolları (2. Lig takımı)|tvf.org.tr/lig/kadinlar-2-ligi
@tr2|K|B.REŞİTPAŞA|Büyük Reşitpaşa Ortaokulu|tvf.org.tr/lig/kadinlar-2-ligi
@tr2|K|ARNAVUTKÖY|Arnavutköy Belediye Spor|tvf.org.tr/lig/kadinlar-2-ligi
@tr2|K|BAHÇELİEV-2|Bahçelievler Belediye Spor (2. Lig takımı)|tvf.org.tr/lig/kadinlar-2-ligi
@tr2|K|BEYKENT|Beylikdüzü Beykent|tvf.org.tr/lig/kadinlar-2-ligi
@tr2|K|ÇATALCA BLD|Çatalca Belediye Spor|tvf.org.tr/lig/kadinlar-2-ligi
@tr2|K|YEŞİLYURT-2|Yeşilyurt (2. Lig takımı)|tvf.org.tr/lig/kadinlar-2-ligi
@tr2|E|YENİŞEHİR|Yenişehir Belediye Spor|tvf.org.tr/lig/erkekler-2-ligi
@tr2|E|İNEGÖL BLD|İnegöl Belediyespor|tvf.org.tr/lig/erkekler-2-ligi
@tr2|E|ACIPAYAM|Acıpayam Gençlik Spor|tvf.org.tr/lig/erkekler-2-ligi
@tr2|E|KARACABEY|Karacabey Belediye|tvf.org.tr/lig/erkekler-2-ligi
@tr2|E|G.KARAKAYA|Güner Karakaya|tvf.org.tr/lig/erkekler-2-ligi
@tr2|E|KONYA BŞB|Konya Büyükşehir Belediye Spor|tvf.org.tr/lig-fikstur/erkekler-2-ligi
@tr2|E|YILDIZ SP|Yıldız Spor|tvf.org.tr/lig/erkekler-2-ligi
@tr2|E|MİLAS BLD|Milas Belediye|tvf.org.tr/lig/erkekler-2-ligi
@pl|E|WARTA ZAW|Aluron CMC Warta Zawiercie|tauronliga.pl/teams/id/2.html
Michael Wright|S|1|-
Bartosz Kwolek|OH|2|-
Aaron Russell|OH|3|-
Miłosz Zniszczoł|MB|5|-
Jakub Kochanowski|MB|7|-
Bartłomiej Bołądź|OPP|9|-
Jakub Popiwczak|L|10|-
Kamil Rychlicki|OPP|11|-
Adrian Markiewicz|MB|12|-
Miguel Tavares Rodrigues|S|15|-
Mateusz Bieniek|MB|20|-
Tomasz Fornal|OH|21|-
Dawid Ogórek|L|37|-
Patryk Łaba|OH|99|-
@pl|E|LUK LUBLIN|BOGDANKA LUK Lublin|tauronliga.pl/teams/id/45.html
Moussé Gueye|MB|1|-
Marcin Komenda|S|4|-
Mikołaj Sawicki|OH|5|-
Mateusz Malinowski|OPP|6|-
Jakub Wachnik|OH|7|-
Paweł Rusin|OH|8|-
Wilfredo Leon Venero|OH|9|-
Tomohiro Ogawa|L|10|-
Aleks Grozdanov|MB|11|-
Ran Takahashi|OH|12|-
Daenan Gyimah|MB|16|-
Maciej Zając|MB|20|-
Rafał Prokopczuk|S|24|-
Kewin Sasak|OPP|35|-
@pl|E|PROJEKT W|PGE Projekt Warszawa|tauronliga.pl/teams/id/62.html
Mohammadnima Bateni|MB|1|-
Jan Firlej|S|5|-
Karol Kłos|MB|6|-
Kévin Tillie|OH|7|-
Yurii Semeniuk|MB|9|-
Bartosz Bednorz|OH|10|-
Aleksander Śliwka|OH|11|-
Maciej Olenderek|L|14|-
Bartosz Gomułka|OPP|15|-
Yuri Romano|OPP|16|-
Brandon Koppers|OH|17|-
Damian Wojtaszek|L|18|-
Piotr Szlęzak|OH|20|-
Bartłomiej Lemański|MB|77|-
Michał Kozłowski|S|85|-
Jakub Strulak|MB|99|-
@pl|E|RESOVIA|Asseco Resovia Rzeszów|tauronliga.pl/teams/id/3.html
Mateusz Poręba|MB|1|-
Dawid Woch|MB|2|-
Wiktor Nowak|S|3|-
Kamil Kwasowski|OH|4|-
Łukasz Kaczmarek|OPP|5|-
Danny Demyanenko|MB|6|-
Tobias Christian Brand|OH|10|-
Artur Szalpuk|OH|12|-
Michał Potera|L|13|-
Paweł Zatorski|L|16|-
Klemen Čebulj|OH|18|-
Marcin Janusz|S|19|-
Karol Butryn|OPP|21|-
Bela Florian Bartha|MB|22|-
Tymoteusz Lenik|MB|24|-
@pl|E|SKRA|PGE GiEK SKRA Bełchatów|tauronliga.pl/teams/id/61.html
Alan Souza|OPP|1|-
Maksym Kędzierski|L|3|-
Błażej Bień|S|4|-
Arkadiusz Żakieta|OPP|5|-
Zouheir El Graoui|OH|7|-
Igor Grobelny|OH|9|-
Antoine Pothron|OH|11|-
Grzegorz Łomacz|S|12|-
Mateusz Nowak|MB|13|-
Michał Szalacha|MB|15|-
Adam Kowalski|L|16|-
Bartłomiej Zawalski|MB|19|-
Jordan Zaleszczyk|MB|23|-
Kajetan Tokajuk|OH|27|-
@pl|E|AZS OLSZT|Energa Indykpol AZS Olsztyn|tauronliga.pl/teams/id/24.html
Jakub Majchrzak|MB|1|-
Moritz Karlitzek|OH|2|-
Bartosz Sławiński|S|3|-
Łukasz Kozub|S|4|-
Jakub Ciunajtis|L|5|-
Johannes Tille|S|6|-
Maciej Moszczyński|OH|8|-
Seweryn Lipiński|MB|11|-
Karol Urbanowicz|MB|12|-
Kacper Sienkiewicz|OH|13|-
Kuba Hawryluk|L|14|-
Paweł Halaba|OH|15|-
Paweł Cieślik|MB|19|-
Karol Borkowski|OH|22|-
Arthur Szwarc|OPP|31|-
Dimitar Dimitrov|OPP|74|-
@pl|E|JASTRZĘBIE|Jastrzębie Barkom|tauronliga.pl/teams/id/8.html
Lorenzo Pope|OH|3|-
Maxwell Elgert|S|4|-
Brodie Hofer|OH|5|-
Adam Lorenc|OPP|7|-
Andrii Rohozhyn|MB|8|-
Jakob Thelle|S|10|-
Vladyslav Shchurov|MB|12|-
Vasyl Tupchii|OPP|13|-
Wojciech Dudzik|MB|18|-
Bartosz Firszt|OH|19|-
Kamil Szymura|L|20|-
Yaroslav Pampushko|L|21|-
Bartłomiej Potrykus|OH|23|-
Sebastian Adamczyk|MB|31|-
@pl|E|ZAKSA|ZAKSA Kędzierzyn-Koźle|tauronliga.pl/teams/id/21.html
Remigiusz Kapica|OPP|1|-
Quinn Lester Isaacson|S|5|-
Marcel Steyer|L|7|-
Fabian Plak|MB|8|-
Marcin Kania|MB|9|-
Mateusz Rećko|OPP|10|-
Bartosz Fijałek|L|11|-
Bartosz Zych|OH|12|-
Rafał Szymura|OH|13|-
Jan Zimmermann|S|17|-
Thomas Pujol|OH|20|-
Aleksander Maciejewski|MB|23|-
Szymon Jakubiszak|MB|34|-
Kamil Kosiba|OH|66|-
Marcin Krawiecki|S|77|-
@pl|K|BUDOWLANI|PGE Budowlani Łódź|tauronligakobiet.pl/teams/id/19.html
Aleksandra Kazała|OH|1|-
Martyna Grajber-Nowakowska|OH|2|-
Joanna Lelonkiewicz|MB|4|-
Julita Molenda|OH|6|-
Polina Herasymchuk|MB|9|-
Katarzyna Wenerska|S|10|-
Saša Planinšec|MB|11|-
Rodica Buterez|OH|12|-
Kornelia Drosdowska|L|16|-
Maja Storck|OPP|17|-
Justyna Łysiak|L|18|-
Didona Iuna Catalina Zadorojnai|OPP|21|-
Nadia Siuda|S|22|-
Paulina Majkowska|MB|71|-
@pl|K|DEVELOPRES|KS DevelopRes Rzeszów|tauronligakobiet.pl/teams/id/32.html
Dominika Pierzchała|MB|1|-
Laura Jansen|OH|2|-
Martyna Łazowska|S|4|-
Aleksandra Gryka|MB|5|-
Marrit Jasper|OH|6|-
Julita Piasecka|OH|8|-
Weronika Centka-Tietianiec|MB|9|-
Taylor Mims|OPP|10|-
Mika Grbavica|OPP|11|-
Justyna Jankowska|MB|15|-
Zuzanna Suska|L|16|-
Magdalena Bukovska|OH|17|-
Alicja Grabka|S|21|-
Uliana Kotar|MB|26|-
Karolina Pancewicz|L|77|-
@pl|K|ŁKS ŁÓDŹ|ŁKS Commercecon Łódź|tauronligakobiet.pl/teams/id/47.html
Karla Antunović|S|1|-
Aleksandra Staniaszek|MB|2|-
Regiane Bidias|OH|5|-
Anna Obiała|MB|6|-
Pola Nowakowska|OH|9|-
Oleksandra Milenko|OH|10|-
Elles Dambrink|OPP|15|-
Sandra Mikołajewska|L|16|-
Sonia Stefanik|MB|17|-
Julia Sobalska|S|19|-
Anna Pawłowska|L|20|-
Maja Szymańska|OPP|21|-
Suvi Kokkonen|OH|55|-
Magdalena Jurczyk|MB|95|-
@pl|K|CHEMIK|LOTTO Chemik Police|tauronligakobiet.pl/teams/id/20.html
Wiktoria Przybyło|OH|2|-
Agata Milewska|MB|4|-
Julia Bogucka|L|5|-
Liliana Wójcik|OH|7|-
Agata Nowak|L|8|-
Natalia Mędrzyk|OH|14|-
Ewelina Mieszała|MB|15|-
Dominika Ziołnowska|MB|17|-
Oliwia Sieradzka|OPP|18|-
Magdalena Bagniak|OPP|19|-
Katarzyna Partyka|S|20|-
Julia Orzoł|OH|22|-
Maja Koput|MB|23|-
Pola Janicka|S|55|-
@pl|K|RADOMKA|MOYA Radomka Radom|tauronligakobiet.pl/teams/id/58.html
Kateryna Zhylinska|MB|3|-
Oleksandra Molchanova|S|5|-
Krystyna Niemtseva|L|6|-
Agnieszka Cur-Słomka|OPP|7|-
Aleksandra Dudek|OH|8|-
Marta Fedyk|OH|10|-
Zofia Sobanty|OH|13|-
Kornelia Garita|MB|15|-
Brigitta Petrenkó|S|16|-
Weronika Gierszewska|OPP|17|-
Iga Marszałkowicz|MB|18|-
Kinga Stronias|OH|22|-
@pl|K|UNI OPOLE|UNI Opole|tauronligakobiet.pl/teams/id/7.html
Wirginia Mulka|S|6|-
Andriana Pavlyk|OH|8|-
Daria Wieczorek|OH|9|-
Klaudia Łyduch|L|10|-
Vasja Filipović|MB|17|-
Katarzyna Zaroślińska-Król|OPP|18|-
Katarzyna Połeć|MB|20|-
Sydney Palazzolo|OH|22|-
Gabriela Makarowska-Kulej|S|23|-
Ailama Cese|OH|26|-
Julia Piotrowska|L|30|-
Natalia Kecher|MB|31|-
Iga Kępa|OPP|33|-
@pl|K|MKS KALISZ|NETLAND MKS Kalisz|tauronligakobiet.pl/teams/id/54.html
Anna Bodasińska|L|2|-
Yalain Regla De La Pena Gonzalez|OPP|3|-
Isidora Rodić|OH|4|-
Anna Lewandowska|MB|6|-
Nina Stojiljković|S|9|-
Zuzanna Kuligowska|OH|10|-
Nadia Łuszyńska|L|11|-
Oliwia Nastawska|MB|13|-
Jelena Vulin|OPP|15|-
Aneta Wilczek|OH|17|-
Nikola Witkowska|MB|18|-
Sonia Kubacka|MB|21|-
Jaidyn Blanchfield|OH|22|-
Paulina Zaborowska|S|24|-
Koleta Łyszkiewicz|OH|77|-
@pl|K|PAŁAC BYD|Metalkas Pałac Bydgoszcz|tauronligakobiet.pl/teams/id/48.html
Marta Pol|MB|1|-
Monika Jagła|L|4|-
Marta Łyczakowska|S|5|-
Oliwia Ziółkowska|L|7|-
Atena Kołakowska|S|8|-
Wiktoria Makarewicz|OH|12|-
Katherine Ferguson|MB|15|-
Emilia Pinczewska|OH|16|-
Julia Hewelt|OH|18|-
Alina Bartkowska-Kluza|OPP|19|-
Patrycja Wróbel|MB|21|-
Martyna Dulska|OH|24|-
Gabriela Dębowska|MB|25|-
@it|E|PERUGIA|Sir Susa Scai Perugia|legavolley.it/team/6865
Mathis Henno|OH|4|2005
Simone Giannelli|S|6|1996
Ferre Reggers|OPP|7|2003
Agustin Loser|MB|8|1997
Stefano Cappadona|S|9|2005
Luca Loreti|L|10|2005
Sebastian Solé|MB|11|1991
David Kollator|OPP|12|2003
Kamil Semeniuk|OH|16|1996
Oleh Plotnytskyi|OH|17|1997
Giovanni Sanguinetti|MB|18|2000
Marco Gaggini|L|20|2002
Seyed Matin Hosseini|OH|21|2005
Federico Crosato|MB|22|2002
@it|E|LUBE CIV|Cucine Lube Civitanova|legavolley.it/team/6860
Simeon Nikolov|S|1|2006
Giovanni Maria Gargiulo|MB|3|1999
Eric Loeppky|OH|4|1998
Francesco Bisotto|L|6|2002
Fabio Balaso|L|7|1995
Alberto Polo|MB|8|1995
Davide Gardini|OH|9|1999
Miran Kujundzic|OH|10|1997
Aleksandar Nikolov|OH|11|2003
Francesco Zoppellari|S|15|1997
Jackson Howe|MB|17|1998
Maksym Tonkonoh|OPP|18|2007
Antonin Klimes|MB|19|2005
Mattia Bottolo|OH|21|2000
@it|E|TRENTINO|Itas Trentino|legavolley.it/team/6862
Federico Roberti|OH|2|2004
Nicola Zonta|S|4|2000
Alessandro Michieletto|OH|5|2001
Riccardo Sbertoli|S|6|1998
Riccardo Gollini|L|7|2000
Theo Faure|OPP|11|1999
Elia Bossi|MB|12|1994
Gabriele Laurenzano|L|13|2003
Daniele Lavia|OH|15|1999
Renars-Paul Jansons|OPP|17|2002
Adriano Xavier Cavalcante|OH|18|2002
Flavio Resende Gualberto|MB|23|1993
Aleksandar Nedeljkovic|MB|29|1997
Simon Valentin Torwie|MB|33|2001
@it|E|PIACENZA|Gas Sales Bluenergy Piacenza|legavolley.it/team/6861
Merrick McHenry|MB|1|2000
Cooper Robinson|OH|2|2002
Paolo Porro|S|5|2001
Henri Emmanuel Leon|OPP|6|2003
Domenico Pace|L|8|2000
Nikola Brboric|OH|9|2006
Francesco Comparoni|MB|10|2001
Gianluca Galassi|MB|12|1997
Manuel Zlatanov|OH|13|2008
Dragan Travica|S|14|1986
Francesco Rizzo|L|15|2008
Daniel Iyegbekedo|MB|21|2007
Josè Miguel Gutierrez|OH|22|2001
Alessandro Bovolenta|OPP|23|2004
@it|E|MODENA|Valsa Group Modena|legavolley.it/team/6867
Arthur Bento|OH|1|2004
Amir Tizi-Oualou|S|3|2005
Luke Perry|L|4|1995
Pardo Mati|MB|5|2006
Sil Meijs|OPP|6|2002
Thomas Jaeschke|OH|7|1993
Nicolo Garello|OH|8|2007
Leonardo Barbanti|S|9|2006
Luca Tauletta|MB|10|2003
Federico Menchetti|L|13|2007
Luca Porro|OH|17|2004
Gabriele Di Martino|MB|18|1997
Roberto Russo|MB|19|1997
Nik Mujanovic|OPP|20|2004
Massimiliano Volpe|MB|23|2008
@it|E|VERONA|Rana Verona|legavolley.it/team/6864
Lorenzo Cortesia|MB|2|1999
Francesco Recine|OH|3|1999
Leonardo Scanferla|L|4|1998
Kellian Motta Paes|S|5|2002
Marco Vitelli|MB|6|1996
Matteo Staforini|L|7|2003
Tommaso Ichino|OH|8|2004
Noumory Keita|OH|9|2001
Micah Christenson|S|11|1993
Anders Mol|OPP|12|1997
Santiago Orduna|S|14|1983
Lukas Glatz|OH|16|2005
Simone Anzani|MB|17|1992
Rok Mozic|OH|19|2002
Paul Buchegger|OPP|20|1996
Denys Veletskyi|MB|23|2000
@it|E|CISTERNA|Cisterna Volley|legavolley.it/team/6859
Vilmos Szabo|S|1|2002
Giulio Magalini|OH|3|2001
Lorenzo Magliano|OH|5|2005
Shikun Peng|MB|6|2000
Tommaso Barotto|OPP|7|2005
Milosz Jan Wrobel|MB|9|2006
Filippo Lanza|OH|10|1991
Alessandro Fanizza|S|11|2004
Francesco Pierri|L|14|1999
Miguel Angel Martinez Palacios|OPP|17|2003
Daniele Mazzone|MB|18|1992
Noa Duflos-Rossi|OH|22|2007
Jacopo Tosti|MB|24|2008
Filippo Federici|L|77|2000
@it|E|MONZA|Vero Volley Monza|legavolley.it/team/6868
Zhasmin Velichkov|OH|1|2007
Diego Frascio|OPP|2|2006
Leonardo Bonacchi|S|3|2007
Flavio Morazzini|L|4|2005
Nicolo Mapelli|OPP|5|2008
Jacopo Massari|OH|6|1988
Andrew Rowan|S|7|2003
Iliya Petkov|MB|9|1996
Bara Fall|MB|10|1997
Thomas Beretta|MB|13|1990
Hryhorii Khotsevitch|OH|17|2008
Nicola Pesaresi|L|18|1991
Pierre Perin|OH|19|2004
Victorio Ceban|MB|22|2001
Axel Juul Larsen|OH|25|2004
@it|K|CONEGLIANO|Prosecco Doc A.Carraro Imoco Conegliano|legavolleyfemminile.it/club/prosecco-doc-a-carraro-imoco-conegliano/710953/roster/
Gabriela Braga Guimaraes|OH|1|-
Ting Zhu|OH|4|-
Linda Manfredini|MB|5|-
Raphaela Folie|MB|7|-
Anna Piovesan|OH|8|-
Monica De Gennaro|L|10|-
Isabelle Haak|OPP|11|-
Di Yao|S|12|-
Elena Arici|L|13|-
Joanna Wolosz|S|14|-
Merit Chinenyenwa Adigwe|OPP|15|-
Anastasia Cekulaev|MB|16|-
Sarah Fahr|MB|19|-
Fatoumatta Sillah|OH|23|-
@it|K|SCANDICCI|Savino Del Bene Scandicci|legavolleyfemminile.it/club/savino-del-bene-scandicci/710955/roster/
Chidera Blessing Eze|S|2|-
Kiera Van Ryk|OPP|3|-
Avery Skinner|OH|4|-
Imma Sirressi|L|5|-
Sofia D'Odorico|OH|6|-
Lise Van Hecke|OPP|7|-
Maja Aleksic|MB|8|-
Caterina Bosetti|OH|9|-
Maja Ognjenovic|S|10|-
Martina Armini|L|11|-
Emma Graziani|MB|13|-
Linda Nwakalor|MB|14|-
Julia Isabelle Bergmann|OH|17|-
Sara Alberti|MB|22|-
@it|K|MILANO|Numia Vero Volley Milano|legavolleyfemminile.it/club/numia-vero-volley-milano/710951/roster/
Valeria Vazquez Gomez|OH|2|-
Francesca Bosio|S|4|-
Yoshino Sato|OH|5|-
Virginia Paola Di Napoli|L|7|-
Jennifer Boldini|S|9|-
Benedetta Maria Sartori|MB|10|-
Anna Danesi|MB|11|-
Aida Dautova|MB|13|-
Hena Kurtagic|MB|14|-
Khalia Lanier|OH|16|-
Alondra Denis Tapia Cruz|OPP|17|-
Paola Egonu|OPP|18|-
Rebecca Piva|OH|25|-
Eleonora Fersino|L|80|-
@it|K|NOVARA|Igor Gorgonzola Novara|legavolleyfemminile.it/club/igor-gorgonzola-novara/710948/roster/
Ludovica Franzoso|L|1|-
Anna Dodson|MB|2|-
Carlotta Cambi|S|3|-
Britt Herbots|OH|4|-
Federica Squarcini|MB|5|-
Emilia Weske|OPP|7|-
Kaja Grobelna|OPP|8|-
Lina Alsmeier|OH|9|-
Ilenia Moro|L|10|-
Benedetta Bartolini|MB|11|-
Sara Bonifacio|MB|13|-
Giulia Carraro|S|14|-
Tatiana Tolok|OH|17|-
Julia Gambatto Kudiess|MB|18|-
Elena Perinelli|OH|23|-
@it|K|CHIERI|Reale Mutua Fenera Chieri '76|legavolleyfemminile.it/club/reale-mutua-fenera-chieri-76/710954/roster/
Alessia Regoni|L|3|-
Ilaria Spirito|L|5|-
Reagan Cooper|OH|6|-
Katja Eckl|MB|7|-
Marina Lubian|MB|9|-
Sarah Van Aalen|S|10|-
Stella Nervini|OH|11|-
Marina Giacomello|OPP|12|-
Anett Nemeth|OPP|13|-
Corina Glaab|S|15|-
Anna Gray|MB|17|-
Yasmina Akrari|MB|18|-
Abagayle Elizabeth Kathryn Guezen|OH|21|-
Logan Eggleston|OH|33|-
@it|K|VALLEFOGL|Megabox Ond. Savio Vallefoglia|legavolleyfemminile.it/club/megabox-ond-savio-vallefoglia/710950/roster/
Erblira Bici|OPP|1|-
Alessia Bolzonetti|OH|3|-
Tai Masyn Bierria|OH|4|-
Sophie Andrea Blasi|L|5|-
Gaia Giovannini|OH|6|-
Chiara De Bortoli|L|7|-
Sonia Candi|MB|8|-
Alexandra Frantti|OH|9|-
Ulrike Bridi|S|10|-
Elizaveta Kochurina|MB|11|-
Lucia Varela Gomez|MB|12|-
Lara Davidovic|OPP|13|-
Jenna Camille Gray|S|14|-
Loveth Oghosasere Omoruyi|OH|21|-
@it|K|BERGAMO|ChorusLife Volley Bergamo|legavolleyfemminile.it/club/choruslife-volley-bergamo/710944/roster/
Juliette Gelin|L|1|-
Silke Van Avermaet|MB|2|-
Maria Teresa Bassi|OH|3|-
Kendall Kipp|OPP|5|-
Elena Pietrini|OH|7|-
Giada Agazzi|MB|8|-
Ilaria Battistoni|S|9|-
Safa Allaoui|S|10|-
Erika Esposito|OH|15|-
Denise Meli|MB|17|-
Maria Adelaide Babatunde|MB|18|-
Anna Rocca|L|21|-
Melanie Parra|OH|23|-
Federica Carletti|OH|55|-
@it|K|UYBA|Laica Cioccolato Uyba|legavolleyfemminile.it/club/laica-cioccolato-uyba/710946/roster/
Valeria Battista|OH|1|-
Federica Pelloni|L|2|-
Ajack Jhon Majak Malual|OPP|3|-
Maia Carlotta Monaco|MB|4|-
Nanami Seki|S|5|-
Dalila Marchesini|MB|6|-
Francesca Parlangeli|L|10|-
Asia Spaziano|S|11|-
Matilde Munarini|MB|13|-
Paola Martinez Vela|OPP|15|-
Alice Torcolacci|MB|18|-
Leana Grozer|OH|19|-
Miku Otomo|OH|20|-
Yukiko Wada|OPP|21|-
Adelina Ungureanu|OH|29|-
@br|E|CRUZEIRO|Sada Cruzeiro Vôlei|cbv.com.br/volei-de-quadra/superliga-a-masculina/clubes/2253015/sada-cruzeiro-volei
OPPENKOSKI|OPP|1|-
BRUNO|MB|2|-
GUSTAVO|S|3|-
OTÁVIO|MB|4|-
MATHEUS|S|5|-
VELASCO|MB|6|-
WALLACE|OPP|8|-
LEAL|OH|9|-
DAVI|L|10|-
RODRIGO|OH|11|-
LUCAS|OH|15|-
LUCÃO|MB|16|-
ALEXANDRE|L|17|-
RAFAEL|OH|18|-
ARMOA|OH|19|-
CAIO|S|20|-
@br|E|RENATA|Vôlei Renata|cbv.com.br/volei-de-quadra/superliga-a-masculina/clubes/2253014/volei-renata
BRUNO|S|1|-
CRISTIANO|S|2|-
MARTINEZ|OH|3|-
OTAVIO|S|4|-
MARCUS|OH|5|-
VINI|OH|6|-
PINTA|MB|7|-
GUILHERME|S|8|-
YAN|MB|9|-
WITALLO JUAN|MB|10|-
ERIK MAYAN|MB|11|-
BRUNO LIMA|OPP|12|-
MICHAEL|OH|13|-
DOUGLAS|OH|14|-
PEDRINHO|L|15|-
EDER|MB|16|-
@br|E|PRAIA|Praia Clube Uberlândia Vôlei|cbv.com.br/volei-de-quadra/superliga-a-masculina/clubes/2253016/praia-clube-uberlandia-volei
FORSTER|S|1|-
FILIPINHO|L|2|-
LUKINHAS|S|3|-
FRANCO|OPP|4|-
LUCAS LÓH|OH|5|-
FUSCA|L|6|-
PAULO|OH|7|-
WILSON|OH|8|-
WESLEEN|OPP|9|-
WENNDER|MB|11|-
ISAC|MB|12|-
WAGÃO|MB|16|-
JOAQUIM|OH|17|-
RYAN|OH|18|-
VOSS|MB|21|-
RESLEY|S|48|-
@br|E|MINAS|Itambé Minas|cbv.com.br/volei-de-quadra/superliga-a-masculina/clubes/2253017/itambe-minas
JOSE ALVAREZ|OPP|1|-
ERICK|OH|2|-
MICHEL|MB|3|-
KAYRON|OPP|4|-
BRYAN|OPP|5|-
WINCK|S|6|-
PEPE|S|7|-
LUCARELLI|OH|8|-
DANIEL|OH|9|-
HENRIQUE GOUVEIA|S|10|-
THIAGUINHO|S|11|-
LUCAS CAMBUIM|MB|12|-
LAMEIRA|OH|13|-
LUZEIRO|L|14|-
MAIQUE|L|15|-
LUIZ|L|16|-
@br|E|SUZANO|Suzano Vôlei|cbv.com.br/volei-de-quadra/superliga-a-masculina/clubes/2253020/suzano-volei
ALVARO|MB|1|-
BENTO|S|2|-
LUKINHA|L|3|-
LUISINHO|S|4|-
BORGES|OH|5|-
ROBERT|OH|6|-
MATEUS|S|7|-
SABINO|OPP|8|-
BAESSO|OH|10|-
ALISSON|OH|11|-
BIELER|S|12|-
TAICHI|L|13|-
LUCAS|MB|14|-
RIAD|MB|15|-
LEO|MB|16|-
LUIZ|OH|17|-
@br|E|GUARULHOS|Sil Vôlei Guarulhos|cbv.com.br/volei-de-quadra/superliga-a-masculina/clubes/2253021/sil-volei-guarulhos
EDUARDO|OH|2|-
SANDRO|S|5|-
SÁNCHEZ|OPP|6|-
JOÃO CENTOLA|L|7|-
L. OISHI|L|8|-
JAQUES|OPP|9|-
PEDRO H.|MB|10|-
DANIEL F.|OH|11|-
DUDU|S|12|-
HENRIQUE|MB|13|-
MACHADO|OH|14|-
ARTUR|MB|15|-
T. VACCARI|OH|16|-
MURILLO|S|18|-
PARRA|OH|19|-
THALES FALCÃO|MB|22|-
@br|E|MONTE CARM|Azulim/Sicoob Aracoop/Monte Carmelo|cbv.com.br/volei-de-quadra/superliga-a-masculina/clubes/2253018/azulim-sicoob-aracoop-monte-carmelo
ANDRÉ|OPP|1|-
ANTONY|OH|2|-
GUILHERME HENRIQUE|MB|3|-
ANDERSON|S|4|-
BAIOCO|L|5|-
AB|MB|6|-
WALLACE|L|7|-
JOÃO|OH|8|-
RODRIGO|S|9|-
SCHEFFER|OH|10|-
IGOR|OH|11|-
LIMA|OH|12|-
VINICIUS|MB|14|-
MEIRELES|OPP|16|-
HISHAM EWAIS|OPP|17|-
PEZÃO|OPP|18|-
@br|E|GOIÁS|Saneago Goiás Vôlei|cbv.com.br/volei-de-quadra/superliga-a-masculina/clubes/2253024/saneago-goias-volei
MATHEUS|L|2|-
EDUARDO|OH|3|-
BRUNÃO|MB|4|-
FRANCISCO POMBEIRO|S|5|-
MARCO|S|6|-
GOIANO|OPP|7|-
CARÍSIO|S|8|-
MAYRON|S|9|-
JUNINHO|MB|10|-
BERTOLINI|MB|11|-
RODRIGO|OH|12|-
GAEL|MB|15|-
BATAGIM|OH|17|-
RAMMÉ|MB|18|-
MATEUS|OH|19|-
VALENTIN|L|21|-
@br|K|PRAIA|Dentil Praia Clube|cbv.com.br/volei-de-quadra/superliga-a-feminina/clubes/2253036/dentil-praia-clube
NATINHA|L|2|-
MACRIS|S|3|-
ADENIZIA|MB|5|-
KUZNETSOVA|OH|7|-
LARA|MB|8|-
SABRINA|OPP|9|-
MICHELLE|OH|10|-
ANDREA MITROVIC|OH|11|-
CARLA|OPP|13|-
FABÍOLA|S|14|-
DRUSSYLA|OH|15|-
SUELEN|L|17|-
LANNA|MB|18|-
CAROL|MB|19|-
MILLA|S|20|-
@br|K|MINAS|Gerdau Minas|cbv.com.br/volei-de-quadra/superliga-a-feminina/clubes/2253028/gerdau-minas
FRANCINE|S|1|-
JULIA NOWICKA|S|2|-
MAIARA|OH|3|-
AMANDA|OPP|4|-
JHEOVANA|OPP|5|-
THAISA|MB|6|-
NYEME|L|7|-
GIOVANA|MB|8|-
JULIA KOEHLER|MB|9|-
HEREDIA COLON|OH|10|-
LUZIA|MB|11|-
LARISSA|L|12|-
JOHNSON|OH|14|-
ANNA|OH|15|-
VALLENTINA|OPP|16|-
ANA RUDIGER|OH|18|-
@br|K|FLAMENGO|Sesc RJ Flamengo|cbv.com.br/volei-de-quadra/superliga-a-feminina/clubes/2253032/sesc-rj-flamengo
VIVIAN|S|1|-
WANK|OH|2|-
OSMAJIC|MB|3|-
JUJU GANDRA|MB|4|-
JAQUE SCHMITZ|OPP|5|-
GIOVANNA|OH|6|-
LORENA|MB|7|-
ARIELE|OH|8|-
TAINARA|OPP|10|-
KARINA|OH|11|-
BIA PARANHOS|MB|13|-
MIKAELA|OH|14|-
NAYLA|MB|16|-
GIOVANA|S|20|-
VICTORIA|L|21|-
LAÍS|L|22|-
@br|K|OSASCO|Osasco São Cristóvão Saúde|cbv.com.br/volei-de-quadra/superliga-a-feminina/clubes/2253029/osasco-sao-cristovao-saude
LARA MOLINARI|L|1|-
MAYHARA|MB|2|-
MAGDALENA STYSIAK|OPP|3|-
LARA NASCIMENTO|MB|4|-
ANASTASIA GUERRA|OH|6|-
LAYS|MB|7|-
TIFFANY|OH|9|-
KEYLA|L|10|-
AMANDA|OH|13|-
LARISSA|MB|14|-
MARIANA|OH|15|-
MARINA|S|16|-
LORRAYNA|OPP|17|-
REBECA|OH|19|-
MARCELLE|L|22|-
ANA CLARA|S|23|-
@br|K|BAURU|Sesi Vôlei Bauru|cbv.com.br/volei-de-quadra/superliga-a-feminina/clubes/2253037/sesi-volei-bauru
MILKA|MB|1|-
DIANA|MB|2|-
DANI LINS|S|3|-
CLAUDINHA|S|4|-
MARIA PAULA|MB|5|-
SOFIA MALDONADO|OH|6|-
FINGALL|OPP|7|-
ISABELLA|OH|8|-
LÍVIA|MB|9|-
LARA|MB|11|-
MAIRA|OH|14|-
BRUNA|OPP|16|-
ACOSTA|OH|17|-
SOFIA WIIL|L|19|-
LELÊ|L|20|-
@br|K|FLUMINENSE|Fluminense F.C.|cbv.com.br/volei-de-quadra/superliga-a-feminina/clubes/2258076/fluminense-fc
JULIA DE PAULA|OH|1|-
NATÁLIA|OH|2|-
VIC MARTINI|OH|3|-
DANI SEIBT|MB|4|-
BERTOLINO|OH|5|-
AMANDA|S|6|-
ALINE SEGATO|OH|7|-
ANA MEDINA|OPP|8|-
GABI MARTINS|MB|9|-
VALQUÍRIA|MB|10|-
PRI HELDES|S|11|-
ARIANE|OPP|13|-
C. PARACATU|MB|15|-
GABI SANTIN|L|17|-
BETINA|S|18|-
ANA ALICE|MB|19|-
@br|K|SANCOR|Sancor Seguros Vôlei|cbv.com.br/volei-de-quadra/superliga-a-feminina/clubes/2253033/sancor-seguros-volei
ANI|L|1|-
BRUNA COSTA|S|2|-
GROSSI|OH|3|-
JUSSARA|MB|4|-
CECHETTO|OPP|5|-
GABI CÂNDIDO|OH|6|-
PARISE|OH|8|-
LUIZA VICENTE|OH|9|-
ANA MARCELIN|MB|10|-
LETICIA|L|12|-
MIKAELLA|S|14|-
KATRYNE|MB|16|-
REBECA|MB|18|-
KYRA HOLT|OH|20|-
@br|K|MACKENZIE|Batavo Mackenzie|cbv.com.br/volei-de-quadra/superliga-a-feminina/clubes/2253035/batavo-mackenzie
ROSE|S|1|-
LIA ROSA|MB|2|-
SARAELEN|MB|3|-
GABI|L|4|-
MALU|OH|5|-
ALINE|MB|6|-
MAËVA|OPP|7|-
CLARINHA|OH|8|-
LYARA|S|9|-
ARIANNE|OPP|10|-
URIAS|MB|11|-
PAULA|OH|12|-
KELLY|MB|13|-
MANU|MB|14|-
PAULINA|L|15|-
GEOVANNA|OH|16|-
@jp|K|HISAMITSU|SAGA Hisamitsu Springs|svleague.jp/en/team/sagahm/player/
Araki Ayaka|MB|2|-
Kitamado Ayane|OH|3|-
Marta Levinska|OPP|4|-
Nakajima Sae|OH|5|-
Fukazawa Megumi|OH|6|-
Nishimura Minami|L|7|-
Hirayama Shion|MB|8|-
Mandai Manami|S|9|-
Momii Aki|S|10|-
Sakae Erika|S|11|-
Yoshitake Mika|OPP|13|-
Ogino Meika|OH|14|-
Semba Kokoro|L|15|-
Anastasia Stalnaya|OH|18|-
Inoue Miina|MB|19|-
@jp|K|MARVELOUS|Osaka Marvelous|svleague.jp/en/team/osaka/player/
Aoyagi Kyoko|MB|1|-
Hayashi Kotona|OH|2|-
Furukawa Airi|OPP|3|-
Shiode Hitomi|S|4|-
Naruse Momoka|MB|5|-
Tanaka Mizuki|OH|6|-
Higashi Mina|S|7|-
Oyama Haruka|MB|8|-
Brionne Butler|MB|9|-
Nishizaki Mana|L|10|-
Meguro Yuka|L|11|-
Hanna Orthmann|OPP|12|-
Akahoshi Nanase|S|14|-
Glayce Vasconcelos|OH|15|-
Fukumura Koyumi|OH|17|-
Tokumoto Nanami|OH|18|-
@jp|K|NEC RR|NEC Red Rockets Kawasaki|svleague.jp/en/team/nec/player/
Yamada Nichika|MB|1|-
Daikuzono Sayaka|L|3|-
Hirota Ai|OH|4|-
Sawada Yuka|S|6|-
Kinoe Moeka|MB|7|-
Nojima Kasumi|MB|8|-
Kodama Natsumi|L|9|-
Nakagawa Tsukasa|S|10|-
Furuya Chinami|OH|11|-
Sasaki Haruko|OH|12|-
Takahashi Misuzu|OH|13|-
Hasebe Naka|MB|14|-
Sylvia Chinelo Nwakalor|OPP|15|-
Okawa Aimi|OH|16|-
Ito Ichiyo|MB|17|-
Ciara Morgan Debell|OH|18|-
@jp|K|PFU|PFU BlueCats Ishikawa Kahoku|svleague.jp/en/team/pfu/player/
Yokota Mami|MB|1|-
Goto Kaede|L|2|-
Kurata Shuri|S|3|-
Kawasaki Reina|OH|4|-
Omura Kiiro|OH|5|-
Hosonuma Aya|MB|6|-
Funada Ririka|L|7|-
Okuma Kisa|OH|8|-
Kawazoe Miyu|OH|9|-
Nagatomo Mayu|MB|10|-
Matsui Tamaki|S|11|-
Uemura Anna|OH|12|-
Nishikawa Yuki|OH|13|-
Ropez Liza|MB|14|-
Thatdao Nuekjang|MB|15|-
Jaali Winters|OH|17|-
@jp|K|HIMEJI|Victorina Himeji|svleague.jp/en/team/himeji/player/
Sakurai Miki|S|2|-
Tanaka Saki|OPP|3|-
Sasaki Chihiro|MB|4|-
Ito Mao|MB|5|-
Inoue Fuka|L|6|-
Mira Krasimirova Todorova|MB|7|-
Ohshima Kyoka|S|8|-
Kawamata Kokomi|OPP|9|-
Asano Nanami|MB|11|-
Nonaka Rui|OH|12|-
Fukudome Satomi|L|13|-
Nozue Tomona|OH|14|-
Yamamoto Yuna|OH|15|-
Ninomiya Mizuki|S|16|-
Anna Haak|OH|17|-
Camilla Mingardi|OH|18|-
@jp|K|ALEEZA|Aleeza Aichi|svleague.jp/en/team/aaichi/player/
Shigihara Hinata|OH|1|-
Kosa Furi|S|3|-
Kasai Riri|OH|4|-
Yokota Sayaka|MB|5|-
Lindsey Ruddins|OPP|6|-
Funane Ayana|OPP|7|-
Sato Ayano|S|8|-
Yoshinaga Yuki|OH|9|-
Nakamura Haruka|L|12|-
Nootsara Tomkom|S|13|-
Laura Kunzler|OH|14|-
Tateishi Yuka|L|15|-
Nakada Aimi|MB|17|-
Mitome Shiori|OH|18|-
Iwashima Yuka|MB|19|-
Kitagawa Mio|MB|20|-
@jp|K|GUNMA|Gunma Greenwings|svleague.jp/en/team/gunma/player/
Alina Popova|OH|1|-
Sato Riko|MB|2|-
Shima Mikoto|OH|3|-
Kudo Maho|L|4|-
Niida Momoko|OH|5|-
Otomo Moka|S|6|-
Nakano Yasuha|OH|7|-
Takaso Minami|OH|8|-
Yamashita Haruka|S|9|-
Olivia Rozanski|OH|10|-
Shimamura Haruyo|MB|11|-
Hori Yuka|OH|12|-
Tsutsumi Arina|OH|13|-
Yoshikawa Sunaho|MB|14|-
Jovana Stevanovic|MB|15|-
Thuy Thi Thanh Tran|OH|16|-
@jp|K|AGEO|Saitama Ageo Medics|svleague.jp/en/team/ageo/player/
Yamanaka Hiroyo|MB|1|-
Iwasaki Koyomi|S|2|-
Hamamatsu Asuka|MB|4|-
Meguro Aki|OH|6|-
Inoue Nanami|MB|7|-
Yamaji Rina|OH|8|-
Ishiro Sora|OPP|9|-
Kaneda Shuka|OH|10|-
Irisawa Mai|MB|11|-
Okumuoba Fuyumihaui|OH|14|-
Izabella Maria Rapacz|OPP|16|-
Kamata Saki|S|17|-
Gonda Hirona|MB|18|-
Chatchu-On Moksri|OH|19|-
Takeno Hikaru|L|20|-
Koyama Mei|S|22|-
@jp|E|BLUTEON|Osaka Bluteon|svleague.jp/en/team/osakab/player/
Nakamura Shunsuke|S|3|-
Tomita Shoma|OH|5|-
Antoine Brizard|S|6|-
Nakamoto Kenyu|OH|8|-
Yamauchi Akihiro|MB|10|-
Nishida Yuji|OPP|11|-
Yamamoto Tomohiro|L|13|-
Kai Masato|OH|15|-
Iga Ryohei|L|16|-
Nishiyama Hiroto|OPP|18|-
Nishikawa Keitaro|MB|19|-
Bryan Bagunas|OH|22|-
Evbade-Dan IK Larry|MB|23|-
Fynnian McCarthy|MB|33|-
Miguel Lopez|OH|81|-
@jp|E|SUNTORY|Suntory Sunbirds Osaka|svleague.jp/en/team/suntory/player/
Onodera Taishi|MB|1|-
Sato Kenji|MB|2|-
Shimokawa Ryo|S|5|-
Luciano Palonsky|OH|7|-
Sekita Masahiro|S|8|-
Tsai Pei Chang|MB|9|-
Wassim Ben Tara|OPP|10|-
Oniki Ren|MB|14|-
Kiire Yoshimitsu|L|15|-
Sonae Kazuma|L|17|-
Egor Kliuka|OH|18|-
Kai Kotaro|OPP|19|-
Someno Hikaru|OH|20|-
Takahashi Rui|OH|21|-
Kuwada Kenshin|OH|22|-
Kashiwada Tatsuki|MB|23|-
@jp|E|STINGS|JTEKT Stings Aichi|svleague.jp/en/team/stingsaichi/player/
Fujinaka Yuto|OH|1|-
Takahashi Kentaro|MB|2|-
Sakai Sayato|MB|3|-
Kawaguchi Shuto|MB|4|-
Kawahigashi Yudai|S|6|-
Araki Takuma|L|7|-
Stephen Boyer|OPP|9|-
Fujinaka Kenya|OH|10|-
Nunes Judson|MB|11|-
Fujiwara Naoya|OH|12|-
Demizu Mitsuki|OH|16|-
Maeda Issei|S|17|-
Takahashi Kazuyuki|L|21|-
Iwamoto Daigo|MB|22|-
Torey Defalco|OH|23|-
Takahashi Keihan|OPP|24|-
@jp|E|WOLFDOGS|Wolfdogs Nagoya|svleague.jp/en/team/wdnagoya/player/
Yamada Shuzo|OH|1|-
Sawada Akira|MB|2|-
Fukatsu Hideomi|S|3|-
Yamazaki Masahiro|MB|4|-
Anton Brehme|MB|6|-
Maeda Ryogo|S|8|-
Aymen Bouguerra|OH|9|-
Jenia Grebennikov|L|10|-
Denda Ryota|MB|11|-
Mizumachi Taito|OH|12|-
Miyaura Kento|OPP|15|-
Ichikawa Kenta|L|17|-
Toyoda Jo|OPP|22|-
Yamazaki Akito|OH|26|-
Donovan Dzavoronok|OH|44|-
Norbert Huber|MB|99|-
@jp|E|THUNDERS|Hiroshima Thunders|svleague.jp/en/team/hiroshima/player/
Yanakita Yuri|OH|1|-
Higuchi Yuki|MB|2|-
Nishimura Makoto|L|3|-
Miwa Hiromasa|MB|4|-
Mobin Nasri Mastanabad|OH|5|-
Arai Yudai|OH|7|-
Takanashi Kaiki|MB|9|-
Takaki Keishiro|L|10|-
Sakashita Junya|OH|11|-
Nishimoto Keigo|MB|15|-
Nishi Chihiro|MB|16|-
Kaneko Masaki|S|17|-
Yamamoto Shohei|OH|18|-
Abe Daiki|S|20|-
Eiro Motoki|S|21|-
Yamamoto Hayato|OH|22|-
@jp|E|TOKYO GB|Tokyo Great Bears|svleague.jp/en/team/tokyogb/player/
Ito Riku|MB|2|-
Fukatsu Akihiro|S|3|-
Jan Kozamernik|MB|4|-
Bartosz Kurek|OPP|6|-
Yanagida Masahiro|OH|8|-
Koga Taichiro|L|10|-
Goto Rikuto|OH|11|-
Murayama Go|MB|12|-
Otake Issei|MB|13|-
Luciano Vicentin|OH|17|-
Mark Rura|OPP|20|-
Jere Heiskanen|OH|24|-
Ohmae Ryuki|L|29|-
Kawano Takuma|OH|30|-
Kurokawa Ryusei|S|31|-
Kondo Ranmaru|S|32|-
@jp|E|SAKAI|Nippon Steel Sakai Blazers|svleague.jp/en/team/sakai/player/
Yamane Hiroyuki|MB|2|-
Yasui Kosuke|OH|3|-
Mori Aiki|L|6|-
Takanashi Kenta|OH|7|-
Akima Naoto|MB|8|-
Oya Masaki|S|9|-
Watanabe Cole|MB|10|-
Eto Takumi|S|15|-
Kamimura Ryunosuke|OPP|17|-
Alex Saaremaa|MB|18|-
Nakanishi Takehiro|S|20|-
Takemoto Yutaro|MB|21|-
Kakizaki Akira|OH|22|-
Minamiguchi Tatsuki|L|23|-
Chizoba Neves|OPP|77|-
Tommaso Rinaldi|OH|90|-
@jp|E|TORAY|Toray Arrows Shizuoka|svleague.jp/en/team/trshizuoka/player/
Namba Takahiro|MB|1|-
Shin Takahiro|S|2|-
Skyler Varga|OH|4|-
Gabriel Garcia|OPP|5|-
Kusumoto Gaku|OH|6|-
Dearmas Alain|OH|7|-
Nakashima Kento|S|8|-
Mawatari Takumi|OH|9|-
Shigeto Tobiastakeshi|OH|10|-
Fujinaka Soshi|L|11|-
Yamada Daiki|OH|12|-
Edoardo Caneschi|MB|14|-
Ri Haku|MB|15|-
Kamijo Reimondo|MB|16|-
Maki Hiroaki|OH|18|-
Takeda Taishu|L|19|-
`;
/* gerçek ezeli rekabetler (yalnız bilinen şehir/kulüp rekabetleri; uydurma eşleşme yok) */
const GERCEK_RAKIP=[["K","FENERBAH","GALATASA"],["E","FENERBAH","GALATASA"],["K","VAKIFBAN","ECZACIBA"],["E","HALKBAN","ZİRAAT BK"],
  ["K","BUDOWLANI","ŁKS ŁÓDŹ"],["K","FLAMENGO","FLUMINENSE"],["K","PRAIA","MINAS"],["E","CRUZEIRO","MINAS"],["E","BLUTEON","SUNTORY"]];
/* veri → GERCEK_KULUP[lig][K/E] = 8 kısa ad (LEAGUES sırası), GERCEK_KADRO[kısa ad][K/E] = [[ad,poz,no,doğumYılı],...] */
const GERCEK_KULUP={},GERCEK_KADRO={},GERCEK_TAM={};
(function(){const PZ={S:"Pasör",OH:"Smaçör",MB:"Orta Oyuncu",OPP:"Pasör Çaprazı",L:"Libero"};let cur=null;
  /* tümü büyük harf (Brezilya lakapları) → baş harf büyük; "SOYAD Ad" (bazı kaynaklar) zaten düzeltildi */
  const tc=w=>w.length>1&&w===w.toUpperCase()&&/\p{Lu}/u.test(w)?w[0]+w.slice(1).toLowerCase():w;
  GERCEK_VERI.split("\n").forEach(l=>{l=l.trim();if(!l)return;const f=l.split("|");
    if(l[0]==="@"){const lg=f[0].slice(1),g=f[1],ab=f[2];(GERCEK_KULUP[lg]=GERCEK_KULUP[lg]||{K:[],E:[]})[g].push(ab);
      GERCEK_TAM[ab]=f[3];(GERCEK_KADRO[ab]=GERCEK_KADRO[ab]||{K:[],E:[]});cur=GERCEK_KADRO[ab][g];return}
    if(cur)cur.push([f[0].split(" ").map(tc).join(" "),PZ[f[1]]||"Smaçör",f[2]==="-"?0:+f[2],f[3]==="-"?0:+f[3]])});
})();
