/**
 * Từ điển Anh - Việt tích hợp sẵn cho các từ vựng học thuật trình độ C1 (VSTEP Bậc 5/6).
 * Khi người dùng bôi đen hoặc click đúp vào một từ:
 * 1. Hệ thống kiểm tra từ điển tiếng Việt nội bộ (LOCAL_DICTIONARY) để trả về nghĩa tiếng Việt, phiên âm, loại từ, ví dụ tức thì.
 * 2. Nếu không có trong từ điển nội bộ, hệ thống gọi Free Dictionary API (https://api.dictionaryapi.dev/api/v2/entries/en/<word>)
 *    để lấy phiên âm, loại từ, định nghĩa tiếng Anh và ví dụ thực tế.
 *
 * Bạn có thể dễ dàng thêm từ vựng mới vào LOCAL_DICTIONARY bên dưới theo cùng định dạng.
 */
window.LOCAL_DICTIONARY = {
  "ubiquitous": {
    phonetic: "/juːˈbɪk.wɪ.təs/",
    pos: "adjective",
    vi: "có mặt ở khắp mọi nơi, phổ biến rộng rãi",
    example: "Smartphones have become ubiquitous in modern university classrooms."
  },
  "mitigate": {
    phonetic: "/ˈmɪt.ɪ.ɡeɪt/",
    pos: "verb",
    vi: "làm giảm nhẹ, làm dịu bớt (tác động tiêu cực)",
    example: "Green roofs help mitigate the urban heat island effect."
  },
  "exacerbate": {
    phonetic: "/ɪɡˈzæs.ə.beɪt/",
    pos: "verb",
    vi: "làm trầm trọng thêm, làm tồi tệ hơn",
    example: "Unregulated urban sprawl can exacerbate traffic congestion."
  },
  "staunch": {
    phonetic: "/stɔːntʃ/",
    pos: "adjective",
    vi: "kiên định, trung thành, hết lòng ủng hộ",
    example: "She has long been a staunch advocate of bilingual education."
  },
  "chasm": {
    phonetic: "/ˈkæz.əm/",
    pos: "noun",
    vi: "hố sâu ngăn cách, sự khác biệt lớn",
    example: "Targeted scholarships aim to bridge the chasm between privileged and disadvantaged students."
  },
  "paradox": {
    phonetic: "/ˈpær.ə.dɒks/",
    pos: "noun",
    vi: "nghịch lý",
    example: "It is a paradox that having more information can sometimes make decisions harder."
  },
  "algorithmic": {
    phonetic: "/ˌæl.ɡəˈrɪð.mɪk/",
    pos: "adjective",
    vi: "thuộc về thuật toán",
    example: "Algorithmic curation shapes what articles students encounter online."
  },
  "curation": {
    phonetic: "/kjʊəˈreɪ.ʃən/",
    pos: "noun",
    vi: "sự tuyển chọn, sắp xếp nội dung có chọn lọc",
    example: "Careful curation of academic sources is essential for literature reviews."
  },
  "pedagogical": {
    phonetic: "/ˌped.əˈɡɒdʒ.ɪ.kəl/",
    pos: "adjective",
    vi: "thuộc về sư phạm, giảng dạy",
    example: "Universities must evaluate the pedagogical value of new digital tools."
  },
  "serendipity": {
    phonetic: "/ˌser.ənˈdɪp.ə.ti/",
    pos: "noun",
    vi: "sự tình cờ may mắn (phát hiện thú vị ngoài dự kiến)",
    example: "Browsing physical library shelves often leads to intellectual serendipity."
  },
  "echo": {
    phonetic: "/ˈek.əʊ/",
    pos: "noun / verb",
    vi: "tiếng vang; sự lặp lại (echo chamber: buồng vang thông tin)",
    example: "Social media algorithms can trap users inside an ideological echo chamber."
  },
  "nuanced": {
    phonetic: "/ˈnjuː.ɑːnst/",
    pos: "adjective",
    vi: "tinh tế, có sắc thái đa chiều",
    example: "A C1 essay requires a nuanced understanding of both sides of an argument."
  },
  "cognitive": {
    phonetic: "/ˈkɒɡ.nə.tɪv/",
    pos: "adjective",
    vi: "thuộc về nhận thức, tư duy",
    example: "Reading complex texts strengthens cognitive flexibility."
  },
  "autonomous": {
    phonetic: "/ɔːˈtɒn.ə.məs/",
    pos: "adjective",
    vi: "tự chủ, độc lập",
    example: "Higher education aims to cultivate autonomous learners."
  },
  "indispensable": {
    phonetic: "/ˌɪn.dɪˈspen.sə.bəl/",
    pos: "adjective",
    vi: "không thể thiếu được",
    example: "Critical thinking is an indispensable skill for English majors."
  },
  "microclimate": {
    phonetic: "/ˈmaɪ.krəʊˌklaɪ.mət/",
    pos: "noun",
    vi: "vi khí hậu (khí hậu tại một khu vực nhỏ hẹp)",
    example: "Courtyard trees create a cooler microclimate around the building."
  },
  "biophilic": {
    phonetic: "/ˌbaɪ.əʊˈfɪl.ɪk/",
    pos: "adjective",
    vi: "ưa sinh học, gắn kết với thiên nhiên",
    example: "Biophilic architecture incorporates plants and natural light into offices."
  },
  "metropolitan": {
    phonetic: "/ˌmet.rəˈpɒl.ɪ.tən/",
    pos: "adjective",
    vi: "thuộc về đô thị lớn, thủ phủ",
    example: "Metropolitan areas face rising summer temperatures."
  },
  "permeable": {
    phonetic: "/ˈpɜː.mi.ə.bəl/",
    pos: "adjective",
    vi: "có thể thấm qua (nước, không khí)",
    example: "Permeable pavements allow rainwater to seep into the soil."
  },
  "aesthetic": {
    phonetic: "/iːsˈθet.ɪk/",
    pos: "adjective / noun",
    vi: "thuộc về thẩm mỹ, cái đẹp",
    example: "Vertical gardens offer both aesthetic appeal and cooling benefits."
  },
  "embellishment": {
    phonetic: "/ɪmˈbel.ɪʃ.mənt/",
    pos: "noun",
    vi: "sự tô điểm, vật trang trí thêm",
    example: "Living roofs are far more than mere architectural embellishments."
  },
  "sequester": {
    phonetic: "/sɪˈkwes.tər/",
    pos: "verb",
    vi: "cô lập, hấp thụ và lưu giữ (như cây xanh hấp thụ carbon)",
    example: "Urban forests help sequester carbon dioxide from vehicle emissions."
  },
  "empirical": {
    phonetic: "/ɪmˈpɪr.ɪ.kəl/",
    pos: "adjective",
    vi: "dựa trên thực nghiệm, quan sát thực tế",
    example: "The researcher presented empirical evidence to support her hypothesis."
  },
  "restoration": {
    phonetic: "/ˌres.təˈreɪ.ʃən/",
    pos: "noun",
    vi: "sự phục hồi, khôi phục",
    example: "Walking in a park promotes mental restoration after exams."
  },
  "relentless": {
    phonetic: "/rɪˈlent.ləs/",
    pos: "adjective",
    vi: "không ngừng nghỉ, dai dẳng",
    example: "Relentless notifications make it difficult to concentrate."
  },
  "scarce": {
    phonetic: "/skeəs/",
    pos: "adjective",
    vi: "khan hiếm",
    example: "Undivided attention has become a scarce resource in the digital age."
  },
  "commodity": {
    phonetic: "/kəˈmɒd.ə.ti/",
    pos: "noun",
    vi: "hàng hóa, thứ có giá trị trao đổi",
    example: "User data is treated as a valuable commodity by tech firms."
  },
  "fragmenting": {
    phonetic: "/ˈfræɡ.men.tɪŋ/",
    pos: "verb (participle)",
    vi: "làm phân mảnh, chia nhỏ (sự tập trung)",
    example: "Constant multitasking is fragmenting our attention span."
  },
  "sustained": {
    phonetic: "/səˈsteɪnd/",
    pos: "adjective",
    vi: "liên tục, bền bỉ, kéo dài",
    example: "Writing a thesis requires sustained intellectual effort."
  },
  "compulsively": {
    phonetic: "/kəmˈpʌl.sɪv.li/",
    pos: "adverb",
    vi: "một cách thôi thúc khó cưỡng lại",
    example: "Many students check their phones compulsively every few minutes."
  },
  "superficial": {
    phonetic: "/ˌsuː.pəˈfɪʃ.əl/",
    pos: "adjective",
    vi: "hời hợt, nông cạn, bề ngoài",
    example: "Skimming headlines only provides a superficial grasp of the news."
  },
  "integrity": {
    phonetic: "/ɪnˈteɡ.rə.ti/",
    pos: "noun",
    vi: "tính liêm chính, sự chính trực",
    example: "Academic integrity prohibits submitting AI-generated essays as one's own."
  },
  "plagiarism": {
    phonetic: "/ˈpleɪ.dʒər.ɪ.zəm/",
    pos: "noun",
    vi: "hành vi đạo văn",
    example: "Universities enforce strict penalties for plagiarism."
  },
  "catalyst": {
    phonetic: "/ˈkæt.əl.ɪst/",
    pos: "noun",
    vi: "chất xúc tác, yếu tố thúc đẩy sự thay đổi",
    example: "AI can serve as a catalyst for personalized language learning."
  },
  "obsolete": {
    phonetic: "/ˌɒb.səˈliːt/",
    pos: "adjective",
    vi: "lỗi thời, không còn được sử dụng",
    example: "Rote memorization is becoming obsolete in modern assessment."
  },
  "adaptability": {
    phonetic: "/əˌdæp.təˈbɪl.ə.ti/",
    pos: "noun",
    vi: "khả năng thích nghi",
    example: "Lifelong learning fosters adaptability in a shifting job market."
  },
  "resilience": {
    phonetic: "/rɪˈzɪl.i.əns/",
    pos: "noun",
    vi: "sự kiên cường, khả năng phục hồi nhanh",
    example: "Developing resilience helps graduates navigate career transitions."
  },
  "pivotal": {
    phonetic: "/ˈpɪv.ə.təl/",
    pos: "adjective",
    vi: "then chốt, mang tính bước ngoặt",
    example: "Vocabulary depth plays a pivotal role in achieving VSTEP C1."
  },
  "disparity": {
    phonetic: "/dɪˈspær.ə.ti/",
    pos: "noun",
    vi: "sự chênh lệch, bất bình đẳng",
    example: "There is a stark disparity in digital access between regions."
  },
  "unprecedented": {
    phonetic: "/ʌnˈpres.ɪ.den.tɪd/",
    pos: "adjective",
    vi: "chưa từng có tiền lệ",
    example: "Generative AI has evolved at an unprecedented pace."
  },
  "inversion": {
    phonetic: "/ɪnˈvɜː.ʃən/",
    pos: "noun",
    vi: "cấu trúc đảo ngữ",
    example: "Negative inversion adds formal emphasis in C1 writing."
  },
  "emphasis": {
    phonetic: "/ˈem.fə.sɪs/",
    pos: "noun",
    vi: "sự nhấn mạnh",
    example: "Cleft sentences are used to place emphasis on a specific element."
  },
  "scarcely": {
    phonetic: "/ˈskeəs.li/",
    pos: "adverb",
    vi: "vừa mới ... thì (hầu như không)",
    example: "Scarcely had the lecture begun when the power went out."
  },
  "notwithstanding": {
    phonetic: "/ˌnɒt.wɪθˈstæn.dɪŋ/",
    pos: "preposition / adverb",
    vi: "mặc dù, bất chấp",
    example: "Notwithstanding the technical glitches, the seminar was a success."
  },
  "ambient": {
    phonetic: "/ˈæm.bi.ənt/",
    pos: "adjective",
    vi: "thuộc về môi trường xung quanh",
    example: "Trees can lower ambient temperatures in dense neighborhoods."
  },
  "thermal": {
    phonetic: "/ˈθɜː.məl/",
    pos: "adjective",
    vi: "thuộc về nhiệt",
    example: "Insulation reduces thermal stress inside buildings."
  },
  "evapotranspiration": {
    phonetic: "/ɪˌvæp.əʊ.træn.spɪˈreɪ.ʃən/",
    pos: "noun",
    vi: "sự thoát hơi nước từ đất và thực vật",
    example: "Evapotranspiration from urban parks naturally cools the air."
  },
  "cortisol": {
    phonetic: "/ˈkɔː.tɪ.zɒl/",
    pos: "noun",
    vi: "hormone cortisol (liên quan đến căng thẳng)",
    example: "Exposure to greenery has been linked to lower cortisol levels."
  },
  "deliberate": {
    phonetic: "/dɪˈlɪb.ər.ət/",
    pos: "adjective",
    vi: "có chủ đích, thận trọng, cân nhắc kỹ",
    example: "Mastery requires deliberate practice over many months."
  },
  "decisive": {
    phonetic: "/dɪˈsaɪ.sɪv/",
    pos: "adjective",
    vi: "mang tính quyết định, dứt khoát",
    example: "Clear organization gives test-takers a decisive advantage."
  },
  "anchor": {
    phonetic: "/ˈæŋ.kər/",
    pos: "noun",
    vi: "mỏ neo; điểm tham chiếu ban đầu",
    example: "The first price acts as an anchor for later judgements."
  },
  "attrition": {
    phonetic: "/əˈtrɪʃ.ən/",
    pos: "noun",
    vi: "sự hao mòn, mai một dần",
    example: "Language attrition is common among emigrants."
  },
  "retrieve": {
    phonetic: "/rɪˈtriːv/",
    pos: "verb",
    vi: "lấy lại, truy xuất",
    example: "It takes longer to retrieve words you rarely use."
  },
  "proximity": {
    phonetic: "/prɒkˈsɪm.ə.ti/",
    pos: "noun",
    vi: "sự gần gũi về khoảng cách",
    example: "Proximity does not guarantee conversation."
  },
  "wither": {
    phonetic: "/ˈwɪð.ər/",
    pos: "verb",
    vi: "héo tàn, suy yếu dần",
    example: "Links between departments wither over time."
  },
  "haziest": {
    phonetic: "/ˈheɪ.zi.ɪst/",
    pos: "adjective",
    vi: "mơ hồ nhất (so sánh nhất của hazy)",
    example: "I have only the haziest memory of that day."
  },
  "resentment": {
    phonetic: "/rɪˈzent.mənt/",
    pos: "noun",
    vi: "sự bực bội, oán giận",
    example: "Unfair prices cause resentment."
  },
  "goodwill": {
    phonetic: "/ˌɡʊdˈwɪl/",
    pos: "noun",
    vi: "thiện cảm, uy tín",
    example: "The company lost the goodwill of its customers."
  },
  "sinister": {
    phonetic: "/ˈsɪn.ɪ.stər/",
    pos: "adjective",
    vi: "nham hiểm, đáng ngờ",
    example: "There is nothing sinister about the technique."
  },
  "extravagantly": {
    phonetic: "/ɪkˈstræv.ə.ɡənt.li/",
    pos: "adverb",
    vi: "một cách xa xỉ, quá mức",
    example: "The dish was extravagantly expensive."
  },
  "innovation": {
    phonetic: "/ˌɪn.əˈveɪ.ʃən/",
    pos: "noun",
    vi: "sự đổi mới, sáng kiến",
    example: "Innovation depends on more than technology."
  },
  "inherently": {
    phonetic: "/ɪnˈher.ənt.li/",
    pos: "adverb",
    vi: "vốn dĩ, về bản chất",
    example: "Tourism is not inherently harmful."
  },
  "consecutive": {
    phonetic: "/kənˈsek.jə.tɪv/",
    pos: "adjective",
    vi: "liên tiếp; (phiên dịch) đuổi",
    example: "Consecutive interpreting takes longer."
  },
  "simultaneous": {
    phonetic: "/ˌsɪm.əlˈteɪ.ni.əs/",
    pos: "adjective",
    vi: "đồng thời; (phiên dịch) cabin",
    example: "Simultaneous interpreting requires great concentration."
  },
  "interpreter": {
    phonetic: "/ɪnˈtɜː.prɪ.tər/",
    pos: "noun",
    vi: "phiên dịch viên",
    example: "The interpreter sat in a soundproof booth."
  },
  "notoriously": {
    phonetic: "/nəʊˈtɔː.ri.əs.li/",
    pos: "adverb",
    vi: "nổi tiếng (theo nghĩa xấu)",
    example: "Figures are notoriously easy to mishear."
  },
  "seldom": {
    phonetic: "/ˈsel.dəm/",
    pos: "adverb",
    vi: "hiếm khi",
    example: "She is seldom idle."
  },
  "idle": {
    phonetic: "/ˈaɪ.dəl/",
    pos: "adjective",
    vi: "nhàn rỗi",
    example: "The machine stood idle for weeks."
  },
  "remedy": {
    phonetic: "/ˈrem.ə.di/",
    pos: "noun",
    vi: "phương thuốc; biện pháp khắc phục",
    example: "There is no simple remedy for congestion."
  },
  "obstacle": {
    phonetic: "/ˈɒb.stə.kəl/",
    pos: "noun",
    vi: "trở ngại",
    example: "Cost remains the main obstacle."
  },
  "materialise": {
    phonetic: "/məˈtɪə.ri.ə.laɪz/",
    pos: "verb",
    vi: "trở thành hiện thực",
    example: "The expected chaos failed to materialise."
  },
  "elevated": {
    phonetic: "/ˈel.ɪ.veɪ.tɪd/",
    pos: "adjective",
    vi: "được nâng cao, trên cao",
    example: "They removed the elevated highway."
  },
  "beneficiary": {
    phonetic: "/ˌben.ɪˈfɪʃ.ər.i/",
    pos: "noun",
    vi: "người hưởng lợi",
    example: "Local people should be the main beneficiaries."
  },
  "purist": {
    phonetic: "/ˈpjʊə.rɪst/",
    pos: "noun",
    vi: "người theo chủ nghĩa thuần túy",
    example: "Purists object to the changes."
  },
  "watershed": {
    phonetic: "/ˈwɔː.tə.ʃed/",
    pos: "noun",
    vi: "lưu vực sông; bước ngoặt",
    example: "The city stands in a large watershed."
  },
  "compromise": {
    phonetic: "/ˈkɒm.prə.maɪz/",
    pos: "noun",
    vi: "sự thỏa hiệp",
    example: "The final plan was a compromise."
  },
  "falter": {
    phonetic: "/ˈfɔːl.tər/",
    pos: "verb",
    vi: "ngập ngừng, chùn bước",
    example: "Her voice began to falter."
  },
  "astonishment": {
    phonetic: "/əˈstɒn.ɪʃ.mənt/",
    pos: "noun",
    vi: "sự kinh ngạc",
    example: "He stared at me in astonishment."
  },
  "mechanism": {
    phonetic: "/ˈmek.ə.nɪ.zəm/",
    pos: "noun",
    vi: "cơ chế",
    example: "Few people understand the mechanism of a zip."
  },
  "marshal": {
    phonetic: "/ˈmɑː.ʃəl/",
    pos: "verb",
    vi: "tập hợp, sắp xếp (lý lẽ)",
    example: "She paused to marshal her arguments."
  },
  "ironic": {
    phonetic: "/aɪˈrɒn.ɪk/",
    pos: "adjective",
    vi: "trớ trêu, mỉa mai",
    example: "It is ironic that the safety report was lost."
  },
  "moderate": {
    phonetic: "/ˈmɒd.ər.ət/",
    pos: "adjective",
    vi: "ôn hòa, vừa phải",
    example: "Their opinions became more moderate."
  },
  "subsequent": {
    phonetic: "/ˈsʌb.sɪ.kwənt/",
    pos: "adjective",
    vi: "tiếp theo, sau đó",
    example: "Subsequent studies produced mixed results."
  },
  "markedly": {
    phonetic: "/ˈmɑː.kɪd.li/",
    pos: "adverb",
    vi: "một cách rõ rệt",
    example: "The second ratings were markedly lower."
  },
  "possession": {
    phonetic: "/pəˈzeʃ.ən/",
    pos: "noun",
    vi: "sự sở hữu; vật sở hữu",
    example: "Access is not the same as possession."
  },
  "excruciating": {
    phonetic: "/ɪkˈskruː.ʃi.eɪ.tɪŋ/",
    pos: "adjective",
    vi: "cực kỳ đau đớn, khổ sở",
    example: "Watching myself on film was excruciating."
  },
  "stocktaking": {
    phonetic: "/ˈstɒkˌteɪ.kɪŋ/",
    pos: "noun",
    vi: "việc kiểm kê hàng hóa",
    example: "The shop is closed for stocktaking."
  },
  "referee": {
    phonetic: "/ˌref.əˈriː/",
    pos: "noun",
    vi: "người giới thiệu (hồ sơ); trọng tài",
    example: "One of your referees has not replied."
  },
  "restlessness": {
    phonetic: "/ˈrest.ləs.nəs/",
    pos: "noun",
    vi: "sự bồn chồn",
    example: "Boredom is a form of restlessness."
  },
  "distort": {
    phonetic: "/dɪˈstɔːt/",
    pos: "verb",
    vi: "làm méo mó, xuyên tạc",
    example: "Every flat map distorts reality."
  },
  "navigate": {
    phonetic: "/ˈnæv.ɪ.ɡeɪt/",
    pos: "verb",
    vi: "định hướng, điều hướng",
    example: "Sailors used the map to navigate."
  },
  "revenue": {
    phonetic: "/ˈrev.ən.juː/",
    pos: "noun",
    vi: "doanh thu",
    example: "Tourism generates most of the town's revenue."
  },
  "foothold": {
    phonetic: "/ˈfʊt.həʊld/",
    pos: "noun",
    vi: "chỗ đứng (ban đầu)",
    example: "The firm gained a foothold in Asia."
  },
  "deplete": {
    phonetic: "/dɪˈpliːt/",
    pos: "verb",
    vi: "làm cạn kiệt",
    example: "Overfishing depletes fish stocks."
  },
  "conducive": {
    phonetic: "/kənˈdjuː.sɪv/",
    pos: "adjective",
    vi: "có lợi cho, thuận lợi cho",
    example: "A quiet room is conducive to study."
  },
  "susceptible": {
    phonetic: "/səˈsep.tə.bəl/",
    pos: "adjective",
    vi: "dễ bị ảnh hưởng, dễ mắc",
    example: "Children are susceptible to colds."
  },
  "imperative": {
    phonetic: "/ɪmˈper.ə.tɪv/",
    pos: "adjective",
    vi: "cấp bách, bắt buộc",
    example: "It is imperative that you arrive early."
  },
  "compelling": {
    phonetic: "/kəmˈpel.ɪŋ/",
    pos: "adjective",
    vi: "thuyết phục, hấp dẫn",
    example: "The evidence is compelling."
  },
  "arguably": {
    phonetic: "/ˈɑːɡ.ju.ə.bli/",
    pos: "adverb",
    vi: "có thể cho rằng",
    example: "This is arguably her best book."
  },
  "drawback": {
    phonetic: "/ˈdrɔː.bæk/",
    pos: "noun",
    vi: "nhược điểm",
    example: "The main drawback is the price."
  },
  "sustain": {
    phonetic: "/səˈsteɪn/",
    pos: "verb",
    vi: "duy trì; chống đỡ",
    example: "Such concentration is hard to sustain."
  },
  "displace": {
    phonetic: "/dɪˈspleɪs/",
    pos: "verb",
    vi: "làm di dời, thay thế",
    example: "High rents displace local residents."
  },
  "durable": {
    phonetic: "/ˈdjʊə.rə.bəl/",
    pos: "adjective",
    vi: "bền vững, lâu bền",
    example: "Critical thinking is a durable skill."
  },
  "eligible": {
    phonetic: "/ˈel.ɪ.dʒə.bəl/",
    pos: "adjective",
    vi: "đủ điều kiện",
    example: "She is eligible for a scholarship."
  },
  "overwhelm": {
    phonetic: "/ˌəʊ.vəˈwelm/",
    pos: "verb",
    vi: "làm quá tải, áp đảo",
    example: "Heavy rain can overwhelm the drains."
  }
};
