/* Family tree data. Sourced from /workspace/family-tree/tree.md. Do not invent. */
window.FAMILY = {
  title: "Where You Come From",
  startingId: "daniel",
  people: {
    daniel: {
      id: "daniel",
      name: "Daniel Paul Olson",
      short: "Daniel Olson",
      aliases: ["Daniel Paul Olson", "Daniel Olson", "Olsen"],
      role: "Starting person",
      living: true,
      generation: 1,
      parents: ["dennis", "dianna"],
      spouse: ["anna"],
      children: []
    },
    anna: {
      id: "anna",
      name: "Anna",
      short: "Anna",
      aliases: ["Anna Olson", "Anna Olsen"],
      role: "Daniel's wife",
      living: true,
      maidenNote: "Maiden name unknown",
      generation: 1,
      parents: [],
      spouse: ["daniel"],
      children: []
    },
    dennis: {
      id: "dennis",
      name: "Dennis Olson",
      short: "Dennis Olson",
      aliases: ["Dennis Olson"],
      role: "Father",
      living: true,
      generation: 2,
      parents: ["leonard", "dorothys"],
      spouse: [],
      children: ["daniel"]
    },
    dianna: {
      id: "dianna",
      name: "Dianna Lee Ledford (Jones)",
      short: "Dianna Ledford",
      aliases: ["Dianna Lee Ledford", "Dianna Ledford", "Dianna Jones", "Dianna Lee Jones"],
      role: "Mother",
      living: true,
      generation: 2,
      parents: ["gordon", "amy"],
      spouse: [],
      children: ["daniel"]
    },
    leonard: {
      id: "leonard",
      name: "Leonard Ernest Olson",
      short: "Leonard Olson",
      aliases: ["Leonard Ernest Olson", "Leonard E. Olson", "Leonard Olson"],
      role: "Paternal grandfather",
      living: false,
      years: "8 August 1921 – 18 August 2014",
      place: "Born on a farm near Raymond, Nebraska; lived in Westminster, Colorado; buried at Fort Logan National Cemetery, Denver",
      service: "WWII · Sgt, USAAF",
      generation: 3,
      story: "Daniel's grandfather on his father's side, and the father of Dennis Olson. He was born Leonard Ernest Olson on 8 August 1921 on a farm near Raymond, Nebraska. He was a sergeant in the U.S. Army Air Forces in World War II, from August 1942 to November 1945. He lived in Westminster, Colorado, and is buried at Fort Logan National Cemetery in Denver. His parents were Oscar Emil Olson and Edna Drimmie.",
      origin: "His father, Oscar Emil Olson (Olsson in Sweden), was born in Grimeton parish, Halland, near Varberg, Sweden. His mother, Edna Foster Drimmie, was born in Nebraska.",
      grave: { label: "Find a Grave", href: "https://www.findagrave.com/memorial/134711218/leonard-e-olson" },
      parents: ["oscar", "edna"],
      spouse: ["dorothys"],
      children: ["dennis"],
      sources: [
        { label: "Find a Grave, Leonard E. Olson", href: "https://www.findagrave.com/memorial/134711218/leonard-e-olson" }
      ]
    },
    dorothys: {
      id: "dorothys",
      name: "Dorothy Mae Smith (Olson)",
      short: "Dorothy Smith",
      aliases: ["Dorothy Mae Smith", "Dorothy Smith", "Dorothy Mae Olson", "Dorothy Olson", "Dorothy S. Olson", "Dorothy S.", "paternal grandmother"],
      role: "Paternal grandmother",
      living: false,
      years: "3 March 1925 – 26 February 2006",
      place: "Born Elk Creek, Johnson County, Nebraska; buried at Fort Logan National Cemetery, Denver, with Leonard E. Olson",
      generation: 3,
      story: "Daniel's grandmother on his father's side, and the mother of Dennis Olson. She was born Dorothy Mae Smith on 3 March 1925 in Elk Creek, Johnson County, Nebraska, and died 26 February 2006. She is buried with her husband, Leonard E. Olson, at Fort Logan National Cemetery in Denver. Her parents were Oliver K. Smith and Pearl I. Tucker, as named on her Social Security application (SS-5) in the National Archives Access to Archival Databases. She is not the same person as Dorothy Harshman (Ledford), Daniel's great-grandmother on his mother's side.",
      grave: { label: "Find a Grave", href: "https://www.findagrave.com/memorial/36185545/dorothy-s-olson" },
      parents: ["oliver", "pearl"],
      spouse: ["leonard"],
      children: ["dennis"],
      sources: [
        { label: "Find a Grave, Dorothy S. Olson", href: "https://www.findagrave.com/memorial/36185545/dorothy-s-olson" },
        { label: "Dorothy's Social Security application (SS-5), NARA AAD", href: "https://aad.archives.gov/aad/fielded-search.jsp?dt=3434&tf=F&cat=all&bc=sl" }
      ]
    },
    oliver: {
      id: "oliver",
      name: "Oliver K. Smith",
      short: "Oliver Smith",
      aliases: ["Oliver K. Smith", "Oliver Smith"],
      role: "Great-grandfather",
      living: false,
      years: "",
      place: "",
      generation: 4,
      story: "Father of Dorothy Mae Smith (Olson). Named on her Social Security application (SS-5), NARA AAD. Dates are not listed here.",
      parents: [],
      spouse: ["pearl"],
      children: ["dorothys"],
      sources: [
        { label: "Dorothy's Social Security application (SS-5), NARA AAD", href: "https://aad.archives.gov/aad/fielded-search.jsp?dt=3434&tf=F&cat=all&bc=sl" }
      ]
    },
    pearl: {
      id: "pearl",
      name: "Pearl I. Tucker (Smith)",
      short: "Pearl Tucker",
      aliases: ["Pearl I. Tucker", "Pearl Tucker", "Pearl I. Smith", "Pearl Smith"],
      role: "Great-grandmother",
      living: false,
      years: "",
      place: "",
      generation: 4,
      story: "Mother of Dorothy Mae Smith (Olson). Named under her maiden name, Pearl I. Tucker, on Dorothy's Social Security application (SS-5), NARA AAD. Dates are not listed here.",
      parents: [],
      spouse: ["oliver"],
      children: ["dorothys"],
      sources: [
        { label: "Dorothy's Social Security application (SS-5), NARA AAD", href: "https://aad.archives.gov/aad/fielded-search.jsp?dt=3434&tf=F&cat=all&bc=sl" }
      ]
    },
    oscar: {
      id: "oscar",
      name: "Oscar Emil Olson",
      short: "Oscar Olson",
      aliases: ["Oscar Emil Olson", "Oscar Olson", "Oscar Emil Olsson", "Oscar Olsson"],
      role: "Great-grandfather",
      living: false,
      years: "February 1887 – likely 11 January 1971",
      yearsNote: "Sources give his birthday as the 23rd, 26th, or 29th of February; all are likely. The death date is likely, from the Oak Creek Cemetery record in Raymond, Nebraska.",
      place: "Born in Grimeton parish, Halland (near Varberg), Sweden; died in Denver, Colorado",
      generation: 4,
      story: "Father of Leonard Ernest Olson. He was born in February 1887 in Grimeton parish, Halland, near Varberg, Sweden. The Swedish 1890 and 1900 censuses confirm him as Oskar Emil, born 1887 in Grimeton, living with his parents, Magnus Ernst Olsson and Maria Charlotta Bengtsdotter, on farm no. 15 in Grimeton. That birthplace also matches the World War I draft index and family memory. In Sweden the name was spelled Olsson. He died in Denver, Colorado. The death date is likely, from the Oak Creek Cemetery record in Raymond, Nebraska.",
      origin: "The Swedish spelling of the family name was Olsson. The family lived on farm no. 15 in Grimeton, Halland.",
      parents: ["magnus", "maria"],
      spouse: ["edna"],
      children: ["dean", "albert", "leonard", "ruth", "charlotte", "bud"],
      sources: [
        { label: "Swedish 1890 census, Riksarkivet Folkräkningar (Grimeton no. 15)", href: "https://sok.riksarkivet.se/?postid=Folk_102540760" },
        { label: "Swedish 1900 census, Riksarkivet Folkräkningar (Grimeton no. 15)", href: "https://sok.riksarkivet.se/?postid=Folk_111197717" }
      ]
    },
    edna: {
      id: "edna",
      name: "Edna Foster Drimmie (Olson)",
      short: "Edna Drimmie",
      aliases: ["Edna Foster Drimmie", "Edna Drimmie", "Edna Olson", "Edna Drimmie Olson", "Edna Foster Olson"],
      role: "Great-grandmother",
      living: false,
      years: "Likely 27 November 1890 – 16 September 1972",
      yearsNote: "Both dates are likely, from the Oak Creek Cemetery record in Raymond, Nebraska, and the Social Security Death Index.",
      place: "Born in Nebraska; died in Denver, Colorado",
      generation: 4,
      story: "Mother of Leonard Ernest Olson. She was born on the Raymond farm and inherited it. Her maiden name, Drimmie, is confirmed by Ruth E. Hermance's obituary and by Dean Petrie Olson's Social Security application (SS-5). Her dates are marked likely because they come from the Oak Creek Cemetery record in Raymond, Nebraska, and the Social Security Death Index.",
      parents: [],
      spouse: ["oscar"],
      children: ["dean", "albert", "leonard", "ruth", "charlotte", "bud"],
      sources: [
        { label: "Ruth E. Hermance obituary (maiden name Drimmie)", href: "https://www.drauckerfh.com/obituaries/ruth-e-hermance" }
      ]
    },
    magnus: {
      id: "magnus",
      name: "Magnus Ernst Olsson",
      short: "Magnus Olsson",
      aliases: ["Magnus Ernst Olsson", "Magnus Olsson", "Magnus Ernst Olson", "Magnus Olson"],
      role: "2nd great-grandfather",
      living: false,
      confirmed: true,
      years: "27 December 1853 – likely 20 October 1913",
      yearsNote: "Confirmed as Oscar Emil's father by the Swedish 1890 and 1900 censuses, which give birth year 1853 in Kvibille and list him as a smith in the household at farm no. 15 in Grimeton, Halland. His 27 December 1853 birth date is supported by his baptism record (Kvibille kyrkoarkiv C I/3, Bild 86). The death date is still likely; the census gives years only. Likely married Maria Charlotta Bengtsdotter in Grimeton on 24 October 1876.",
      place: "Born in Kvibille, Halland, Sweden. Blacksmith. Lived on farm no. 15 in Grimeton, Halland.",
      generation: 5,
      story: "Confirmed father of Oscar Emil Olson (Olsson). The Swedish 1890 and 1900 censuses (Riksarkivet Folkräkningar) show the household at Grimeton no. 15, Halland: Magnus Ernst Olsson (born 1853 in Kvibille, smith), Maria Charlotta Bengtsdotter (born 1855 in Grimeton), and their son Oskar Emil (born 1887 in Grimeton). The family lived on farm no. 15 in Grimeton. Magnus's baptism record in Kvibille supports the 27 December 1853 birth date and names his father as Ola Jonsson, a farmhand (ladugårdsdräng) at Dufsgården, Kvibille.",
      parents: ["ola", "hanna"],
      spouse: ["maria"],
      children: ["oscar"],
      sources: [
        { label: "Swedish 1890 census, Riksarkivet Folkräkningar (Grimeton no. 15)", href: "https://sok.riksarkivet.se/?postid=Folk_102540760" },
        { label: "Swedish 1900 census, Riksarkivet Folkräkningar (Grimeton no. 15)", href: "https://sok.riksarkivet.se/?postid=Folk_111197717" },
        { label: "Baptism of Magnus Ernst Olsson, Kvibille kyrkoarkiv C I/3, Bild 86", href: "https://sok.riksarkivet.se/bildvisning/C0010932_00086" }
      ]
    },
    maria: {
      id: "maria",
      name: "Maria Charlotta Bengtsdotter",
      short: "Maria Bengtsdotter",
      aliases: ["Maria Charlotta Bengtsdotter", "Maria Bengtsdotter", "Maria Charlotta Olsson", "Charlotta Bengtsdotter"],
      role: "2nd great-grandmother",
      living: false,
      confirmed: true,
      years: "Likely 14 December 1855 – 31 March 1939",
      yearsNote: "Confirmed as Oscar Emil's mother by the Swedish 1890 and 1900 censuses, which give birth year 1855 in Grimeton and list her in the household at farm no. 15 in Grimeton, Halland. The exact day and the death date are likely; the census gives years only. Likely married Magnus Ernst Olsson in Grimeton on 24 October 1876. She is shown under her patronymic; a married name is not used.",
      place: "Born in Grimeton, Halland, Sweden. Lived on farm no. 15 in Grimeton, Halland.",
      generation: 5,
      story: "Confirmed mother of Oscar Emil Olson (Olsson). The Swedish 1890 and 1900 censuses (Riksarkivet Folkräkningar) show the household at Grimeton no. 15, Halland, with her husband Magnus Ernst Olsson and their son Oskar Emil. The family lived on farm no. 15 in Grimeton. She keeps her patronymic, Bengtsdotter.",
      parents: ["bengt", "britta"],
      spouse: ["magnus"],
      children: ["oscar"],
      sources: [
        { label: "Swedish 1890 census, Riksarkivet Folkräkningar (Grimeton no. 15)", href: "https://sok.riksarkivet.se/?postid=Folk_102540760" },
        { label: "Swedish 1900 census, Riksarkivet Folkräkningar (Grimeton no. 15)", href: "https://sok.riksarkivet.se/?postid=Folk_111197717" }
      ]
    },
    ola: {
      id: "ola",
      name: "Ola Jonsson",
      short: "Ola Jonsson",
      aliases: ["Ola Jonsson", "Ola Jonson"],
      role: "3rd great-grandfather",
      living: false,
      confirmed: true,
      years: "Born December 1821 (compiled tree, not confirmed)",
      yearsNote: "Confirmed as Magnus Ernst Olsson's father by Magnus's baptism record in Kvibille. The baptism names him a farmhand (ladugårdsdräng) at Dufsgården, Kvibille. His own birth date and place (December 1821, Äspinge, Skåne) still come from a compiled tree and are not confirmed by this record.",
      place: "Farmhand (ladugårdsdräng) at Dufsgården, Kvibille. A compiled tree gives a possible birth in Äspinge, Skåne, Sweden (not confirmed by this baptism).",
      generation: 6,
      story: "Confirmed father of Magnus Ernst Olsson. Magnus's baptism record (Kvibille kyrkoarkiv C I/3, Bild 86) names Ola Jonsson, a farmhand (ladugårdsdräng) at Dufsgården, Kvibille.",
      parents: [],
      spouse: ["hanna"],
      children: ["magnus"],
      sources: [
        { label: "Baptism of Magnus Ernst Olsson, Kvibille kyrkoarkiv C I/3, Bild 86", href: "https://sok.riksarkivet.se/bildvisning/C0010932_00086" }
      ]
    },
    hanna: {
      id: "hanna",
      name: "Hanna Walldotter",
      short: "Hanna Walldotter",
      aliases: ["Hanna Walldotter", "Hanna Isaksdotter"],
      role: "3rd great-grandmother",
      living: false,
      possible: true,
      years: "",
      yearsNote: "Possible only. Named as mother on Magnus Ernst Olsson's baptism in Kvibille, but the surname reading is uncertain (old handwriting).",
      place: "",
      generation: 6,
      story: "Possible mother of Magnus Ernst Olsson. Magnus's baptism record (Kvibille kyrkoarkiv C I/3, Bild 86) appears to name Hanna Walldotter; the surname reading is uncertain (old handwriting).",
      parents: [],
      spouse: ["ola"],
      children: ["magnus"],
      sources: [
        { label: "Baptism of Magnus Ernst Olsson, Kvibille kyrkoarkiv C I/3, Bild 86", href: "https://sok.riksarkivet.se/bildvisning/C0010932_00086" }
      ]
    },
    bengt: {
      id: "bengt",
      name: "Bengt Andersson",
      short: "Bengt Andersson",
      aliases: ["Bengt Andersson"],
      role: "3rd great-grandfather",
      living: false,
      possible: true,
      years: "Born 19 November 1818",
      yearsNote: "Possible only. These details come from a compiled tree, not church books.",
      place: "Born in Sweden",
      generation: 6,
      story: "Possible father of Maria Charlotta Bengtsdotter. These details come from a compiled tree, not church books.",
      parents: [],
      spouse: ["britta"],
      children: ["maria"],
      sources: []
    },
    britta: {
      id: "britta",
      name: "Britta Christina Torbjörnsdotter",
      short: "Britta Torbjörnsdotter",
      aliases: ["Britta Christina Torbjörnsdotter", "Britta Torbjörnsdotter", "Britta Kristina Torbjörnsdotter"],
      role: "3rd great-grandmother",
      living: false,
      possible: true,
      years: "Born 11 June 1827",
      yearsNote: "Possible only. These details come from a compiled tree, not church books.",
      place: "Born in Sweden",
      generation: 6,
      story: "Possible mother of Maria Charlotta Bengtsdotter. She keeps her patronymic. These details come from a compiled tree, not church books.",
      parents: [],
      spouse: ["bengt"],
      children: ["maria"],
      sources: []
    },
    dean: {
      id: "dean",
      name: "Dean Petrie Olson",
      short: "Dean Olson",
      aliases: ["Dean Petrie Olson", "Dean Olson"],
      role: "Leonard's brother",
      living: false,
      years: "22 December 1913 – 19 February 2003",
      place: "Born in Raymond, Lancaster County, Nebraska; later the Westminster, Colorado area",
      service: "WWII · Army",
      generation: 3,
      story: "Son of Oscar Emil Olson and Edna Drimmie, and a brother of Leonard Ernest Olson. He was born 22 December 1913 in Raymond, Lancaster County, Nebraska, and died 19 February 2003 in the Westminster, Colorado area. He served in the U.S. Army in World War II.",
      parents: ["oscar", "edna"],
      spouse: [],
      children: [],
      sources: []
    },
    albert: {
      id: "albert",
      name: "Albert Edmund Olson",
      short: "Albert Olson",
      aliases: ["Albert Edmund Olson", "Albert Olson"],
      role: "Leonard's brother",
      living: false,
      years: "31 December 1918 – 18 September 2006",
      place: "Born in Raymond, Nebraska; later the Beaverton, Oregon area",
      generation: 3,
      story: "Son of Oscar Emil Olson and Edna Drimmie, and a brother of Leonard Ernest Olson. He was born 31 December 1918 in Raymond, Nebraska, and died 18 September 2006 in the Beaverton, Oregon area.",
      parents: ["oscar", "edna"],
      spouse: [],
      children: [],
      sources: []
    },
    ruth: {
      id: "ruth",
      name: "Ruth Edna Olson (Hermance)",
      short: "Ruth Olson",
      aliases: ["Ruth Edna Olson", "Ruth Olson", "Ruth Edna Hermance", "Ruth Hermance", "Ruth E. Hermance"],
      role: "Leonard's sister",
      living: false,
      years: "25 September 1927 – 14 October 2023",
      place: "",
      generation: 3,
      story: "Daughter of Oscar Emil Olson and Edna Drimmie, and a sister of Leonard Ernest Olson.",
      obituary: { label: "Obituary", href: "https://www.drauckerfh.com/obituaries/ruth-e-hermance" },
      parents: ["oscar", "edna"],
      spouse: [],
      children: [],
      sources: [
        { label: "Obituary, Draucker Funeral Home", href: "https://www.drauckerfh.com/obituaries/ruth-e-hermance" }
      ]
    },
    charlotte: {
      id: "charlotte",
      name: "Charlotte Olson",
      short: "Charlotte Olson",
      aliases: ["Charlotte Olson"],
      role: "Leonard's sister",
      living: false,
      years: "",
      place: "",
      generation: 3,
      story: "",
      parents: ["oscar", "edna"],
      spouse: [],
      children: [],
      sources: []
    },
    bud: {
      id: "bud",
      name: "Bud Olson",
      short: "Bud Olson",
      aliases: ["Bud Olson"],
      role: "Leonard's brother",
      living: false,
      years: "",
      place: "",
      generation: 3,
      story: "Bud is probably a nickname. No other details are listed here.",
      parents: ["oscar", "edna"],
      spouse: [],
      children: [],
      sources: []
    },
    gordon: {
      id: "gordon",
      name: "Gordon Allen Ledford",
      short: "Gordon Ledford",
      aliases: ["Gordon Allen Ledford", "Gordon Ledford"],
      role: "Maternal grandfather",
      living: false,
      years: "7 August 1939 – 22 July 2022",
      place: "Born Fort Morgan, Colorado; died at home, surrounded by family",
      generation: 3,
      story: "Son of Orbra (O.B.) Ledford and Dorothy Harshman. He grew up and attended school in Wiggins and graduated in 1957. He served four years in the U.S. Navy, stationed at Quonset Point, Rhode Island. His obituary says that while aboard the USS Lake Champlain he participated in returning two astronauts from splashdown, and in the Cuban Missile Crisis in 1962. He attended the University of Northern Colorado on a basketball scholarship, graduated with a bachelor of science in 1971, worked at Buick Chevrolet, owned two Fort Morgan businesses, and farmed south of Wiggins on land homesteaded by his great uncle in the early 1900s. He was a 33rd Degree Mason of the Scottish Rite and played competitive softball into his late seventies, with a senior team that won five national championships. He married Amy Lee Youngblood in June 1959. Memorial service 25 August 2022 at Platte Valley Baptist Church, Fort Morgan.",
      origin: "Ledford and Harshman families of Wiggins and Fort Morgan, Colorado.",
      photo: "photos/gordon.jpg",
      photoAlt: "Studio portrait of Gordon Allen Ledford in a dark suit and blue shirt",
      photoCredit: "Photograph from his obituary at Heer Mortuary, Fort Morgan, Colorado.",
      obituary: { label: "Obituary", href: "https://www.heermortuary.com/obituaries/gordon-ledford" },
      parents: ["orbra", "dorothy"],
      spouse: ["amy"],
      children: ["dianna"],
      sources: [
        { label: "Obituary at Heer Mortuary", href: "https://www.heermortuary.com/obituaries/gordon-ledford" }
      ]
    },
    amy: {
      id: "amy",
      name: "Amy Lee Youngblood (Ledford)",
      short: "Amy Youngblood",
      aliases: ["Amy Lee Youngblood", "Amy Youngblood", "Amy Lee Ledford", "Amy Ledford"],
      role: "Maternal grandmother",
      living: false,
      years: "13 August 1941 – 11 April 2024",
      place: "Born Galena, Kansas; died surrounded by her children",
      generation: 3,
      story: "Daughter of William Arlis / Arlys Youngblood and Inez Montgomery. She grew up in Kansas, moved to Fort Morgan, graduated high school in 1959, and married Gordon Allen Ledford in June 1959. Her father died in 1942, when she was still an infant, and her mother raised two daughters on her own. Amy owned and operated Waterfort Waterbeds for 21 years. She died 11 April 2024, surrounded by her children.",
      origin: "Youngblood and Montgomery lines. Born in Galena, Kansas.",
      photo: "photos/amy.jpg",
      photoAlt: "Portrait of Amy Lee Youngblood smiling, wearing red earrings",
      photoCredit: "Photograph from her obituary at Heer Mortuary, Fort Morgan, Colorado.",
      obituary: { label: "Obituary", href: "https://www.heermortuary.com/obituaries/amy-ledford" },
      parents: ["williamy", "inez"],
      spouse: ["gordon"],
      children: ["dianna"],
      sources: [
        { label: "Obituary at Heer Mortuary", href: "https://www.heermortuary.com/obituaries/amy-ledford" },
        { label: "Earlier memorial page", href: "https://www.heermortuary.com/obituary/5432393" }
      ]
    },
    orbra: {
      id: "orbra",
      name: "Orbra (O.B.) Ledford",
      short: "Orbra Ledford",
      aliases: ["Orbra Ledford", "O.B. Ledford", "OB Ledford", "Orb Ledford", "Orbra Bryan Ledford"],
      role: "Great-grandfather",
      living: false,
      years: "d. 1987",
      yearsNote: "Death year from Dorothy's and Gordon's obituaries. A WikiTree profile, citing censuses that were not re-opened as original images, gives the unconfirmed name Orbra Bryan Ledford, birth 1 August 1907 in Eunice, Texas County, Missouri, and death 27 June 1987 in Denver, Colorado.",
      place: "Wiggins, Colorado; born in Missouri, unconfirmed",
      generation: 4,
      unconfirmed: true,
      story: "Husband of Dorothy Harshman and father of Gordon Allen Ledford. Dorothy's and Gordon's obituaries say he died in 1987. A 1923 class photograph of Old Trail School (also called Reed School) near Wiggins, from the Wiggins Historical Group, shows Orb Ledford in the back row, with Luther, Mable, and Virgie Ledford also in the picture — names a WikiTree profile also gives as siblings. He married Dorothy Harshman on 22 April 1936 in Sterling, Colorado (Dorothy's obituary). A WikiTree profile, citing the 1910–1940 U.S. censuses, identifies him as Orbra Bryan Ledford, born 1 August 1907 in Eunice, Texas County, Missouri, died 27 June 1987 in Denver, son of William S. Ledford and Sarah E. Ledford. Those census images were not re-opened, so the exact birth date, the middle name Bryan, the 27 June 1987 Denver death place, and the identification of his parents remain unconfirmed.",
      origin: "Possible Texas County, Missouri, roots, then Wiggins, Colorado. That move is a lead, not a finished proof.",
      photo: "photos/orb.jpg",
      photoAlt: "Crop of Orb Ledford standing in the back row of the 1923 Old Trail School photograph",
      photoCredit: "Crop of the back row (Orb Ledford, Lester Neville, Dad Murphy, left to right) of the 1923 Old Trail School photograph, Wiggins Historical Group, in the National Register nomination for Old Trail School.",
      extraPhoto: "photos/school-1923.jpg",
      extraPhotoAlt: "Old Trail School and students in 1923, including Orb Ledford in the back row and other Ledford and Harshman children",
      parents: ["wmsledford", "sarahboyd"],
      parentsUnconfirmed: true,
      spouse: ["dorothy"],
      children: ["gordon"],
      sources: [
        { label: "1923 school photograph, National Register nomination (PDF)", href: "https://npgallery.nps.gov/GetAsset/7fdb747f-e547-4083-9d21-9c6bbe0eca66/" },
        { label: "Dorothy Harshman obituary", href: "https://www.heermortuary.com/obituaries/dorothy-ledford" },
        { label: "Gordon Ledford obituary", href: "https://www.heermortuary.com/obituaries/gordon-ledford" },
        { label: "WikiTree profile (compiled, unconfirmed)", href: "https://www.wikitree.com/wiki/Ledford-6946" }
      ]
    },
    dorothy: {
      id: "dorothy",
      name: "Dorothy Harshman (Ledford)",
      short: "Dorothy Harshman",
      aliases: ["Dorothy Harshman", "Dorothy Ledford", "Dorothy (Harshman) Ledford"],
      role: "Great-grandmother",
      living: false,
      years: "1 October 1915 – 31 December 2011",
      place: "Born St. Paul, Minnesota; died at Valley View Villa Care Center, Fort Morgan, Colorado, age 96",
      generation: 4,
      story: "Daughter of Fletcher G. Harshman and Lilian Harshman, born in St. Paul, Minnesota. She was the Wiggins telephone operator. On the evening of 30 May 1935 the sheriff in Fort Morgan called the Wiggins telephone office: cloudbursts were sending a flood down Kiowa and Bijou creeks. Dorothy Harshman and Merrill D. Harshman were in charge of the telephone switchboard. Nearly everyone who had a telephone was notified and asked to warn neighbors in danger. Dorothy stayed through the night, and did not leave until water started coming through the office door. Crossing the street, the water was waist deep. She and Merrill were awarded Bronze Vail Medals by the American Telephone and Telegraph Company. Her obituary calls this the Theodore M. Vail medal for heroism. She was 19 on the day of the flood. She married Orbra Ledford on 22 April 1936 in Sterling, Colorado. She was preceded in death by brothers John, Fletcher, and Merrill Harshman. Interment at Memory Gardens, Fort Morgan. An unconfirmed middle name Edna appears on a WikiTree profile but not in her obituaries, and is not used here.",
      origin: "Born in St. Paul, Minnesota, in 1915. The Harshman family was in Wiggins, Colorado, by the late 1910s, where her father homesteaded land. Earlier origin and her mother's maiden name were not found.",
      photo: "photos/dorothy.jpg",
      photoAlt: "Portrait of Dorothy Harshman in later life, wearing a lavender shirt and glasses",
      photoCredit: "Photograph from her obituary at Heer Mortuary, Fort Morgan, Colorado.",
      obituary: { label: "Obituary", href: "https://www.heermortuary.com/obituaries/dorothy-ledford" },
      parents: ["fletcher", "lilian"],
      spouse: ["orbra"],
      children: ["gordon"],
      sources: [
        { label: "Obituary at Heer Mortuary", href: "https://www.heermortuary.com/obituaries/dorothy-ledford" },
        { label: "Fort Morgan Times obituary", href: "https://www.fortmorgantimes.com/obituaries/dorothy-ledford-co/" },
        { label: "Fort Morgan Times, Long Meadow news, 23 May 2013 (Baer History Book, 1965)", href: "https://www.fortmorgantimes.com/2013/05/23/long-meadow-news-05-21-13/" }
      ]
    },
    williamy: {
      id: "williamy",
      name: "William Arlis / Arlys Youngblood",
      short: "William Youngblood",
      aliases: ["William Arlis Youngblood", "William Arlys Youngblood", "William Arles Youngblood", "William Youngblood"],
      role: "Great-grandfather",
      living: false,
      years: "d. 1942",
      place: "Married in Miami, Oklahoma; death place not confirmed",
      generation: 4,
      story: "Amy's father. He married Inez Montgomery on 19 January 1939 in Miami, Oklahoma, and died in 1942, when Amy was still an infant. Amy's obituary spells his middle name Arlis; Inez's uses Arlys. His parents were not confirmed from a primary record. How he died is still unknown. A compiled family tree not used as proof gives a possible death of 11 May 1942 in Joplin, Missouri, and a possible birth of 28 August 1902 in Boone County, Missouri; those dates remain unconfirmed, and that tree does not name Inez, so it may be a different man. A Missouri death-certificate file opened during research was for a different person (William Smedley Evilsizer), not this William.",
      origin: "Lived and married in the Oklahoma-Missouri area. His earlier origin and his parents' names were not confirmed.",
      parents: [],
      spouse: ["inez"],
      children: ["amy"],
      sources: [
        { label: "Amy Youngblood obituary", href: "https://www.heermortuary.com/obituaries/amy-ledford" },
        { label: "Inez Montgomery obituary", href: "https://www.heermortuary.com/obituaries/inez-youngblood" },
        { label: "Unconfirmed compiled Treece tree", href: "https://genealogycenter.info/treece/getperson.php?personID=I39341&tree=Treece" }
      ]
    },
    inez: {
      id: "inez",
      name: "Inez Montgomery (Youngblood)",
      short: "Inez Montgomery",
      aliases: ["Inez Montgomery", "Inez Youngblood", "Inez Montgomery Youngblood", "Inez Louise Montgomery"],
      role: "Great-grandmother",
      living: false,
      years: "19 May 1917 – 18 November 2007",
      place: "Born Estacada, Oregon (obituary); died at Bee Hive Assisted Living Center, Fort Morgan, Colorado",
      generation: 4,
      story: "Her funeral obituary says she was born 19 May 1917 in Estacada, Oregon, to Carl and Edith Montgomery. She married William Arlis / Arlys Youngblood on 19 January 1939 in Miami, Oklahoma, and was widowed in 1942 with two young daughters. She started teaching in 1944 with two years of college, finished her bachelor's degree in 1951, taught in Baxter Springs, Kansas, then moved with her daughters to Fort Morgan in 1954 and taught at the new Green Acres School until she retired in 1979. She died 18 November 2007 at Bee Hive Assisted Living Center in Fort Morgan. Sisters Doris Martin and Reta Conaway predeceased her; brothers Ross and Rex Montgomery survived her as of 2007. A compiled Social Security and Oregon birth index, later re-opened, gives a middle name Louise and a birthplace of Oregon City (both in Clackamas County). Those compiled details are not the original birth certificate and are marked possible; the display name does not use Louise.",
      origin: "Born in Clackamas County, Oregon (Estacada in her obituary). Her parents are named Carl and Edith Montgomery in her obituary.",
      photo: "photos/inez.jpg",
      photoAlt: "Portrait of Inez Montgomery in a blue jacket, pearls, and glasses",
      photoCredit: "Photograph from her obituary at Heer Mortuary, Fort Morgan, Colorado.",
      obituary: { label: "Obituary", href: "https://www.heermortuary.com/obituaries/inez-youngblood" },
      parents: ["carl", "edith"],
      spouse: ["williamy"],
      children: ["amy"],
      sources: [
        { label: "Obituary at Heer Mortuary", href: "https://www.heermortuary.com/obituaries/inez-youngblood" },
        { label: "Earlier memorial page", href: "https://www.heermortuary.com/obituary/5432393" },
        { label: "Compiled Social Security and Oregon birth index (possible details)", href: "https://sortedbyname.com/letter_w/wilcoxen/index_7.html" }
      ]
    },
    wmsledford: {
      id: "wmsledford",
      name: "William S. Ledford",
      short: "William S. Ledford",
      aliases: ["William S. Ledford", "William Samuel Ledford"],
      role: "Possible 2nd great-grandfather",
      living: false,
      possible: true,
      years: "Dates unconfirmed",
      place: "Texas County, Missouri, then Colorado (census citations, not re-opened)",
      generation: 5,
      story: "Possible father of Orbra Ledford. A WikiTree profile, citing the 1910, 1920, and 1930 U.S. censuses, places William S. Ledford with wife Sarah E. in Ozark, Texas County, Missouri (1910), Bijou, Adams County, Colorado (1920), and Wiggins, Morgan County, Colorado (1930). Those census images were not re-opened, so the identifications and the full name William Samuel, plus the dates sometimes given as 24 October 1867 to 22 April 1955, remain unconfirmed. If those census readings are later confirmed on the original images, the Ledfords moved from the Missouri Ozarks to Colorado between 1910 and 1920, and were in Wiggins by 1930. That move is a lead, not a finished proof.",
      origin: "Documented in compiled census abstracts in Texas County, Missouri, then Colorado. A possible earlier Ledford line is discussed on James Y. Ledford's card.",
      parents: ["jamesy", "bethena"],
      parentsUnconfirmed: true,
      spouse: ["sarahboyd"],
      children: ["orbra"],
      sources: [
        { label: "WikiTree, Orbra Bryan Ledford (compiled, unconfirmed)", href: "https://www.wikitree.com/wiki/Ledford-6946" },
        { label: "WikiTree, Sarah E. Ledford (census abstracts, unconfirmed)", href: "https://www.wikitree.com/wiki/Boyd-11530" }
      ]
    },
    sarahboyd: {
      id: "sarahboyd",
      name: "Sarah E. Ledford",
      short: "Sarah E. Ledford",
      aliases: ["Sarah E. Ledford", "Sarah E. Boyd", "Sarah Elizabeth Boyd", "Sarah Boyd"],
      role: "Possible 2nd great-grandmother",
      living: false,
      possible: true,
      maidenNote: "Maiden name Boyd, unconfirmed",
      years: "Dates unconfirmed",
      place: "Born Missouri, possible, per unverified census abstracts",
      generation: 5,
      story: "Possible mother of Orbra Ledford and possible wife of William S. Ledford. WikiTree gives the maiden name Boyd, a marriage on 29 October 1905 in Eunice, Texas County, Missouri, and a death of 19 June 1955. The 1910–1930 census abstracts on that profile give her birthplace as Missouri and ages that would point to a birth around 1868–1869, which does not match a 1873 date sometimes listed on the same profile. The original marriage book and census images were not opened, so her maiden name, marriage, and dates remain unconfirmed. Her parents were not found.",
      origin: "Missouri, according to unverified census abstracts. Parents and any origin outside the United States were not found.",
      parents: [],
      spouse: ["wmsledford"],
      children: ["orbra"],
      sources: [
        { label: "WikiTree, Sarah Elizabeth (Boyd) Ledford (compiled, unconfirmed)", href: "https://www.wikitree.com/wiki/Boyd-11530" }
      ]
    },
    fletcher: {
      id: "fletcher",
      name: "Fletcher G. Harshman",
      short: "Fletcher Harshman",
      aliases: ["Fletcher G. Harshman", "Fletcher Harshman"],
      role: "2nd great-grandfather",
      living: false,
      years: "Dates not found",
      place: "Morgan County, Colorado, homestead patents, 1917 and 1921",
      generation: 5,
      story: "Father of Dorothy Harshman, per her obituary. Bureau of Land Management records (patent pages opened) show Fletcher G. Harshman received two original homestead patents under the Homestead Act of 1862, totaling 320 acres in Morgan County, Colorado: 17 May 1917, 160 acres, T.3N, R.60W, Section 25, SE¼ (serial COD 0017423); and 28 November 1921, 160 acres, T.3N, R.59W, Section 31, W½E½ (serial COD 0024379). Gordon's obituary says Gordon later farmed south of Wiggins on the land homesteaded by his great uncle in the early 1900s. Whether the exact ground Gordon farmed was Fletcher's patents, or a different great-uncle's claim, is not proven from these records alone. Vital dates and parents were not found. No homestead patent for Merrill D. Harshman was found.",
      origin: "In Colorado by 1917, after Dorothy's 1915 birth in St. Paul, Minnesota. An earlier state or country of origin was not found.",
      parents: [],
      spouse: ["lilian"],
      children: ["dorothy"],
      sources: [
        { label: "Dorothy Harshman obituary", href: "https://www.heermortuary.com/obituaries/dorothy-ledford" },
        { label: "Gordon Ledford obituary", href: "https://www.heermortuary.com/obituaries/gordon-ledford" },
        { label: "BLM homestead patent, 1917", href: "https://thelandpatents.com/patents/cod---0017423" },
        { label: "BLM homestead patent, 1921", href: "https://thelandpatents.com/patents/cod---0024379" },
        { label: "Fletcher G. Harshman patents overview", href: "https://thelandpatents.com/owners/400356" }
      ]
    },
    lilian: {
      id: "lilian",
      name: "Lilian Harshman",
      short: "Lilian Harshman",
      aliases: ["Lilian Harshman", "Lillian Harshman"],
      role: "2nd great-grandmother",
      living: false,
      maidenNote: "Maiden name unknown",
      years: "Dates not found",
      place: "St. Paul, Minnesota, in 1915, then Colorado",
      generation: 5,
      story: "Mother of Dorothy Harshman. Dorothy's obituaries use the spelling Lilian and say Dorothy was born to Fletcher and Lilian Harshman in St. Paul, Minnesota, in 1915. Her maiden name was searched in free marriage indexes, obituaries, and related records and was not found. Her birth and death years were not found.",
      origin: "Present in St. Paul, Minnesota, in 1915. Maiden name and earlier origin were not found.",
      parents: [],
      spouse: ["fletcher"],
      children: ["dorothy"],
      sources: [
        { label: "Dorothy Harshman obituary", href: "https://www.heermortuary.com/obituaries/dorothy-ledford" }
      ]
    },
    carl: {
      id: "carl",
      name: "Carl Montgomery",
      short: "Carl Montgomery",
      aliases: ["Carl Montgomery", "Carl R. Montgomery"],
      role: "2nd great-grandfather",
      living: false,
      years: "Dates not found",
      place: "Named in connection with Clackamas County, Oregon",
      generation: 5,
      story: "Inez's funeral obituary names her parents as Carl and Edith Montgomery. A compiled Social Security NUMIDENT entry and an Oregon birth index name the father of Inez as Carl R. Montgomery. Those compiled indexes are not the original birth certificate, so the middle initial R is marked possible. His own birth, death, and parents were not found.",
      origin: "Tied to Clackamas County, Oregon, by his daughter's 1917 birth. His own birthplace and any immigration origin were not found.",
      parents: [],
      spouse: ["edith"],
      children: ["inez"],
      sources: [
        { label: "Inez Montgomery obituary", href: "https://www.heermortuary.com/obituaries/inez-youngblood" },
        { label: "Compiled index naming Carl R. Montgomery and Edith Wilcoxen (possible)", href: "https://sortedbyname.com/letter_w/wilcoxen/index_7.html" }
      ]
    },
    edith: {
      id: "edith",
      name: "Edith Montgomery",
      short: "Edith Montgomery",
      aliases: ["Edith Montgomery", "Edith Wilcoxen", "Edith (Wilcoxen) Montgomery"],
      role: "2nd great-grandmother",
      living: false,
      possible: true,
      maidenNote: "Maiden name Wilcoxen, possible",
      years: "Dates not found",
      place: "Named in connection with Clackamas County, Oregon",
      generation: 5,
      story: "Inez's funeral obituary names her parents as Carl and Edith Montgomery, so the first name Edith is from that opened obituary. The maiden name Wilcoxen comes from a compiled Social Security NUMIDENT entry and an Oregon birth index, which say Edith Wilcoxen and Carl R. Montgomery (one entry misspells the names) had a daughter Inez on 19 May 1917 in Oregon City or Clackamas County, Oregon. Those compiled indexes are not the original birth certificate, so the maiden name is marked possible. Other women named Edith Wilcoxen appear in the same index and were not treated as the same person. Her own birth, death, and parents were not found.",
      origin: "Tied to Clackamas County, Oregon, by her daughter's 1917 birth. Her own birthplace and any immigration origin were not found.",
      parents: [],
      spouse: ["carl"],
      children: ["inez"],
      sources: [
        { label: "Inez Montgomery obituary (names Edith Montgomery)", href: "https://www.heermortuary.com/obituaries/inez-youngblood" },
        { label: "Compiled Social Security and Oregon birth index (maiden name possible)", href: "https://sortedbyname.com/letter_w/wilcoxen/index_7.html" }
      ]
    },
    jamesy: {
      id: "jamesy",
      name: "James Y. Ledford",
      short: "James Y. Ledford",
      aliases: ["James Y. Ledford", "J. Y. Ledford", "James Younger Ledford"],
      role: "Possible 3rd great-grandfather",
      living: false,
      possible: true,
      years: "Possible dates unconfirmed",
      place: "Texas County, Missouri, by 1890; earlier Kentucky and Tennessee, possible",
      generation: 6,
      story: "A Texas County, Missouri, marriage transcription for 1888–1893 records that on 9 July 1890, Charles Brown of Houston married Hattie E. M. Ledford of Houston, and that J. Y. Ledford gave consent. That is independent evidence of a J. Y. Ledford of parental age in Texas County in 1890. A WikiTree profile identifies James Younger Ledford, born 24 November 1830 at Otter Creek, Wayne County, Kentucky, died 5 May 1911 at Ozark, Texas County, Missouri, husband of Bethena Jane McDonald, as the father of William Samuel Ledford, among others. The census images cited on that profile were not re-opened. The same profile also lists 1880 and 1910 residences in Menifee County, Kentucky, which conflict with a 1911 death in Texas County, Missouri, so two men may have been combined on that page. For that reason the identification of this James as William S. Ledford's father, and the exact dates, remain possible only.",
      origin: "In Texas County, Missouri, by 1890 (marriage consent record). WikiTree census abstracts, not independently re-opened, place a James Ledford born in Kentucky and living in Overton County, Tennessee, by 1850.",
      parents: ["samuel", "martha"],
      parentsUnconfirmed: true,
      spouse: ["bethena"],
      children: ["wmsledford"],
      sources: [
        { label: "Texas County, Missouri, marriage records, 1888–1893 (PDF)", href: "https://texas.mogenweb.org/marriages_1888-1893.pdf" },
        { label: "WikiTree, James Younger Ledford (compiled, possible)", href: "https://www.wikitree.com/wiki/Ledford-6905" }
      ]
    },
    bethena: {
      id: "bethena",
      name: "Bethena Jane McDonald (Ledford)",
      short: "Bethena McDonald",
      aliases: ["Bethena Jane McDonald", "Bethena McDonald", "Bethena Jane Ledford"],
      role: "Possible 3rd great-grandmother",
      living: false,
      possible: true,
      years: "Possible dates unconfirmed",
      place: "Overton County, Tennessee, possible",
      generation: 6,
      story: "WikiTree identifies Bethena Jane McDonald as the wife of James Younger Ledford, married in 1859 in Overton County, Tennessee, and as the mother of William Samuel Ledford. Dates on that profile are 6 January 1844 to 24 March 1896. No independent record naming her was opened, so she remains possible only.",
      origin: "Overton County, Tennessee, according to a compiled WikiTree profile that was not independently confirmed. Earlier origin was not found.",
      parents: [],
      spouse: ["jamesy"],
      children: ["wmsledford"],
      sources: [
        { label: "WikiTree, James Younger Ledford (compiled, possible)", href: "https://www.wikitree.com/wiki/Ledford-6905" }
      ]
    },
    samuel: {
      id: "samuel",
      name: "Samuel H. Ledford",
      short: "Samuel H. Ledford",
      aliases: ["Samuel H. Ledford"],
      role: "Possible 4th great-grandfather",
      living: false,
      possible: true,
      years: "Possible dates unconfirmed",
      place: "Overton County, Tennessee, and Cumberland County, Kentucky, possible",
      generation: 7,
      story: "A WikiTree profile for James Younger Ledford names his parents as Samuel H. Ledford (1804 to 18 January 1872, Cumberland County, Kentucky) and Martha Lucy Hopkins. The profile cites an 1840 U.S. census in Overton County, Tennessee, for a Samuel Ledford household, and an 1850 census there with James, age 20, born in Kentucky, in Samuel's household. The original census images were not opened, so this generation is possible only.",
      origin: "Kentucky and Tennessee by the mid-1800s, according to compiled census abstracts. An origin outside the United States was not proven.",
      parents: [],
      spouse: ["martha"],
      children: ["jamesy"],
      sources: [
        { label: "WikiTree, James Younger Ledford (compiled, possible)", href: "https://www.wikitree.com/wiki/Ledford-6905" }
      ]
    },
    martha: {
      id: "martha",
      name: "Martha Lucy Hopkins (Ledford)",
      short: "Martha Hopkins",
      aliases: ["Martha Lucy Hopkins", "Martha Hopkins", "Martha Lucy Ledford"],
      role: "Possible 4th great-grandmother",
      living: false,
      possible: true,
      years: "Possible dates unconfirmed",
      place: "Dates and places unconfirmed",
      generation: 7,
      story: "Named on the WikiTree profile for James Younger Ledford as Samuel H. Ledford's wife and James's mother, with dates 10 October 1802 to 1850 and a place of Clarke County, Georgia. No independent record naming her was opened, so she remains possible only.",
      origin: "Not independently established. WikiTree only.",
      parents: [],
      spouse: ["samuel"],
      children: ["jamesy"],
      sources: [
        { label: "WikiTree, James Younger Ledford (compiled, possible)", href: "https://www.wikitree.com/wiki/Ledford-6905" }
      ]
    },
    earlier: {
      id: "earlier",
      name: "Possible earlier Ledfords",
      short: "Earlier Ledfords",
      aliases: ["William A. Ledford", "John Ledford", "William Ledford"],
      role: "Possible earlier generations",
      living: false,
      possible: true,
      years: "1700s, unconfirmed",
      place: "Colonial Virginia and North Carolina, unconfirmed",
      generation: 8,
      story: "The same WikiTree ancestor chart continues, without records opened here, to a William A. Ledford (about 1775–1820, Rowan County, North Carolina), John Ledford (1751–1826, Augusta County, Colony of Virginia), and a William Ledford (about 1724–1798). These names were not independently confirmed and are not placed on the tree as established ancestors. They are a research lead only: the compiled tree, if it is right, would mean this Ledford line was already in the American South in the 1700s. The European country of origin was not proven in the free records opened.",
      origin: "Unconfirmed compiled lead to colonial Virginia and North Carolina in the 1700s.",
      parents: [],
      spouse: [],
      children: ["samuel"],
      sources: [
        { label: "WikiTree ancestor chart on James Younger Ledford", href: "https://www.wikitree.com/wiki/Ledford-6905" }
      ]
    },
    merrill: {
      id: "merrill",
      name: "Merrill D. Harshman",
      short: "Merrill Harshman",
      aliases: ["Merrill D. Harshman", "Merrill Harshman", "Merrill Bliss Harshman"],
      role: "Relationship not fully settled",
      living: false,
      unconfirmed: true,
      years: "Appointed postmaster 24 February 1909",
      place: "Wiggins, Colorado",
      generation: 4,
      offTree: true,
      story: "Daniel remembered that his great-grandmother Dorothy Harshman's uncle was the postmaster of Wiggins. Official postal records show Merrill D. Harshman was appointed postmaster of Wiggins on 24 February 1909. He is named again on later appointments through 18 February 1944. Harry Van Dyck Thomas assumed charge on 30 June 1955. The local history reprinted in the Fort Morgan Times says Merrill was postmaster for 46 years, from 1909 to 1955, which matches that span. The post office location is recorded as the NE¼ of Section 15, Township 3 North, Range 60 West. How Merrill is related is not fully settled. Three records still do not line up perfectly: Daniel's family story that Dorothy's uncle was the postmaster; Gordon's obituary, which says Gordon farmed land south of Wiggins homesteaded by his great-uncle in the early 1900s; and Dorothy's own obituary, which says she was preceded in death by brothers John, Fletcher, and Merrill Harshman. Merrill D. Harshman was already postmaster in 1909, six years before Dorothy was born in 1915. He could have been an older brother, or an uncle, with Dorothy also having a younger brother named Merrill. A later obituary for Kirk Douglas Harshman (14 July 1945, Fort Morgan – 2 November 2019) says he was born to Merrill Bliss Harshman and Anne Griscko and grew up in Wiggins on the family farm. That proves a Merrill Bliss Harshman in the same town's family, but it does not prove he is the 1909 postmaster. A 1911 town-directory listing of Merrill as postmaster, plus a J. D. Harshman, jeweler, and Harshman & Axelson, a meat market, appeared in an earlier search snippet. That file could not be re-opened during the audit, so those extra directory details are unconfirmed and are not treated as established facts.",
      origin: "Wiggins, Colorado, from 1909. Earlier origin was not found.",
      parents: [],
      spouse: [],
      children: [],
      sources: [
        { label: "Colorado Postal History Society, Morgan County chronology (PDF)", href: "https://coloradopostalhistorysociety.com/images/PDF/Encyclopedia%20K-P/Morgan%20Cty_c_m.pdf" },
        { label: "Fort Morgan Times, Long Meadow news, 23 May 2013", href: "https://www.fortmorgantimes.com/2013/05/23/long-meadow-news-05-21-13/" },
        { label: "Kirk Douglas Harshman obituary, Powell Tribune", href: "https://www.powelltribune.com/stories/kirk-douglas-harshman,22278" }
      ]
    }
  },
  gens: [
    { id: "parents", title: "Parents", ids: ["dennis", "dianna"] },
    { id: "grandparents", title: "Grandparents", ids: ["leonard", "dorothys", "gordon", "amy"] },
    { id: "great", title: "Great-grandparents", ids: ["oscar", "edna", "oliver", "pearl", "orbra", "dorothy", "williamy", "inez"] },
    { id: "olsonsibs", title: "Leonard's brothers and sisters", ids: ["dean", "albert", "ruth", "charlotte", "bud"] },
    { id: "second", title: "2nd great-grandparents", ids: ["magnus", "maria", "wmsledford", "sarahboyd", "fletcher", "lilian", "carl", "edith"] },
    { id: "thirdsweden", title: "Earlier Swedish lines", ids: ["ola", "hanna", "bengt", "britta"], note: "Ola Jonsson is confirmed as Magnus's father by Magnus's Kvibille baptism. Hanna Walldotter is named in that record, but the surname reading is uncertain (old handwriting), so she stays Possible. Bengt Andersson and Britta Christina Torbjörnsdotter stay Possible; those details come from a compiled tree, not church books." },
    { id: "earlier", title: "Earlier Ledfords", ids: ["jamesy", "bethena", "samuel", "martha", "earlier"], note: "These earlier generations are unconfirmed leads, except that a J. Y. Ledford of parental age is independently named in an 1890 Texas County marriage consent record." }
  ],
  stories: [
    {
      id: "flood",
      title: "Dorothy Harshman stayed at the Wiggins switchboard during the 1935 flood",
      people: ["dorothy", "merrill"],
      body: "This is the story Daniel remembered, and the records back it up.\n\nOn the evening of 30 May 1935, the sheriff in Fort Morgan called the Wiggins telephone office: cloudbursts were sending a flood down Kiowa and Bijou creeks. Dorothy Harshman (later Dorothy Ledford) and Merrill D. Harshman were in charge of the telephone switchboard. Nearly everyone who had a telephone was notified and asked to warn neighbors in danger.\n\nThe flood reached Wiggins from Kiowa Creek about 5 o'clock. By the next morning the streets were five to ten feet deep. Most of the town went to the sand hills east of town, or camped on a hill belonging to the Dr. Hoyt family. Some who stayed home had to stand on tables or climb into the attic. Bridges to Fort Morgan washed out; for several months the only way there was by way of Goodrich. Water in the post office measured five feet eight inches. The north part of the old school / community hall floated about 100 feet until cottonwoods stopped it.\n\nDorothy and Merrill stayed until water came in the doors of the post office building, which also housed the telephone office. Crossing the street, the water was waist deep. They were awarded Bronze Vail Medals by the American Telephone and Telegraph Company. Dorothy's obituary calls this the Theodore M. Vail medal for heroism and says she was the Wiggins telephone operator, stayed all night calling and warning residents in the path of the flood, and did not leave until water started coming through the office door.\n\nDorothy was born 1 October 1915, so she was 19 on the day of the flood. The later 1965 Bijou floods are a separate event, mentioned in the same local history. A contemporary 1935–1936 newspaper clipping of the medal ceremony was not found.",
      sources: [
        { label: "Dorothy Harshman obituary, Heer Mortuary", href: "https://www.heermortuary.com/obituaries/dorothy-ledford" },
        { label: "Fort Morgan Times obituary", href: "https://www.fortmorgantimes.com/obituaries/dorothy-ledford-co/" },
        { label: "Fort Morgan Times, Long Meadow news, 23 May 2013 (Baer History Book, 1965)", href: "https://www.fortmorgantimes.com/2013/05/23/long-meadow-news-05-21-13/" }
      ]
    },
    {
      id: "postmaster",
      title: "Merrill D. Harshman, postmaster of Wiggins",
      people: ["merrill", "dorothy"],
      body: "Daniel remembered that his great-grandmother Dorothy Harshman's uncle was the postmaster of Wiggins. Official postal records show Merrill D. Harshman was appointed postmaster of Wiggins on 24 February 1909. He is named again on later appointments through 18 February 1944. Harry Van Dyck Thomas assumed charge on 30 June 1955. The local history reprinted in the Fort Morgan Times says Merrill was postmaster for 46 years, from 1909 to 1955, which matches that span. The post office location is recorded as the NE¼ of Section 15, Township 3 North, Range 60 West.\n\nHow Merrill is related is not fully settled. See Merrill D. Harshman's card.",
      sources: [
        { label: "Colorado Postal History Society, Morgan County chronology (PDF)", href: "https://coloradopostalhistorysociety.com/images/PDF/Encyclopedia%20K-P/Morgan%20Cty_c_m.pdf" },
        { label: "Fort Morgan Times, Long Meadow news, 23 May 2013", href: "https://www.fortmorgantimes.com/2013/05/23/long-meadow-news-05-21-13/" }
      ]
    },
    {
      id: "homestead",
      title: "The Harshmans homesteaded 320 acres near Wiggins",
      people: ["fletcher", "gordon", "dorothy"],
      body: "Daniel said the Harshmans settled land at Wiggins and farmed it. Gordon's obituary says he later farmed south of Wiggins on the land homesteaded by his great uncle in the early 1900s.\n\nBureau of Land Management records (patent pages opened) show Fletcher G. Harshman — Dorothy's father, per her obituary — received two original homestead patents under the Homestead Act of 1862, totaling 320 acres in Morgan County: 17 May 1917, 160 acres, T.3N, R.60W, Section 25, SE¼; and 28 November 1921, 160 acres, T.3N, R.59W, Section 31, W½E½.\n\nThe postal chronology gives Wiggins at about 40.2306°N, 104.0722°W. The patent coordinates are south of that point. Whether the exact ground Gordon farmed was Fletcher's patents, or a different great-uncle's claim, is not proven from these records alone. No homestead patent for Merrill D. Harshman was found.",
      sources: [
        { label: "BLM homestead patent, 1917", href: "https://thelandpatents.com/patents/cod---0017423" },
        { label: "BLM homestead patent, 1921", href: "https://thelandpatents.com/patents/cod---0024379" },
        { label: "Fletcher G. Harshman patents overview", href: "https://thelandpatents.com/owners/400356" },
        { label: "Gordon Ledford obituary", href: "https://www.heermortuary.com/obituaries/gordon-ledford" }
      ]
    },
    {
      id: "navy",
      title: "Gordon Ledford in the Navy: Cuba and an astronaut splashdown",
      people: ["gordon"],
      body: "Gordon Allen Ledford served four years in the U.S. Navy, stationed at Quonset Point, Rhode Island. His obituary says that while aboard the USS Lake Champlain he participated in returning two astronauts from splashdown, and in the Cuban Missile Crisis in 1962. He attended the University of Northern Colorado on a basketball scholarship, graduated with a bachelor of science in 1971, worked at Buick Chevrolet, owned two Fort Morgan businesses, farmed, was a 33rd Degree Mason of the Scottish Rite, and played competitive softball into his late seventies, with a senior team that won five national championships.",
      sources: [
        { label: "Obituary at Heer Mortuary", href: "https://www.heermortuary.com/obituaries/gordon-ledford" }
      ]
    },
    {
      id: "teacher",
      title: "Inez Montgomery raised two daughters on her own and became a Fort Morgan teacher",
      people: ["inez", "williamy", "amy"],
      body: "Amy's father, William Arlis / Arlys Youngblood, married Inez Montgomery in Miami, Oklahoma, on 19 January 1939 and died in 1942. Amy was born 13 August 1941, so she was still an infant when he died. Inez started teaching in 1944 with two years of college, finished her bachelor's degree in 1951, taught in Baxter Springs, Kansas, then moved with her two daughters to Fort Morgan in 1954 and taught at the new Green Acres School until she retired in 1979.\n\nHow William died is still unknown. A possible 11 May 1942 Joplin date from a compiled tree remains unconfirmed.",
      sources: [
        { label: "Inez Montgomery obituary", href: "https://www.heermortuary.com/obituaries/inez-youngblood" },
        { label: "Amy Youngblood obituary", href: "https://www.heermortuary.com/obituaries/amy-ledford" }
      ]
    },
    {
      id: "school",
      title: "A whole schoolhouse of Ledfords and Harshmans, 1923",
      people: ["orbra"],
      photo: "photos/school-1923.jpg",
      photoAlt: "Old Trail School and students in 1923, including Orb Ledford in the back row",
      body: "A National Register nomination for Wiggins's Old Trail School (Reed School) includes a 1923 class photograph from the Wiggins Historical Group (PDF opened). In the back row is Orb Ledford. Also in the picture are Luther Ledford, Mable Ledford, Virgie Ledford, Mae Ledford, Lucille Ledford, Harve Ledford, Paul Ledford, Alice Harshman, and Lucille Harshman.",
      sources: [
        { label: "Old Trail School National Register nomination (PDF)", href: "https://npgallery.nps.gov/GetAsset/7fdb747f-e547-4083-9d21-9c6bbe0eca66/" }
      ]
    }
  ]
};
