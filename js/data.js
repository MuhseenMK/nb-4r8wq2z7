/* ============================================================
   EVERYTHING YOU MAY WANT TO EDIT LIVES IN THIS FILE.
   - Photo captions: change the text inside "caption".
   - Video captions: type them in the empty "caption" fields below.
   - Quiz, letter, song: all here too.
   Keep the quotes and commas exactly as they are.
   ============================================================ */
window.SITE = {

  /* The site stays locked (countdown only) until this moment.
     21 Dec 2026, 00:00 Nigerian time. */
  unlockAt: "2026-12-21T00:00:00+01:00",

  /* The name under "Happy Birthday" rotates through these */
  names: ["Naima", "Eeemarh", "Naimarh"],

  /* Background music.
     By default the site plays its own built-in melody ("Royal Blossom"), so nothing
     needs to be added and it always works.
     OPTIONAL: to use your own MP3, put it in a folder called music/ and set
     file: "music/theme.mp3". If the file is missing, the built-in melody plays instead. */
  music: {
    file: "",
    volume: 0.85
  },

  /* The 16 photos on the tree (files live in the photos/ folder).
     The order here is the order on the tree, top to bottom. */
  photos: [
    { file: "01.jpg", caption: "Elegance, perfectly in white." },
    { file: "05.jpg", caption: "Born to ride." },
    { file: "02.jpg", caption: "Hala Madrid, Slay Queen edition." },

    { file: "07.jpg", caption: "Colours that match the energy." },
    { file: "11.jpg", caption: "Print on print, and it works." },
    { file: "03.jpg", caption: "Soft colours, serious style." },
    { file: "09.jpg", caption: "Henna, shades, zero effort." },

    { file: "10.jpg", caption: "Lights, camera, Naima." },
    { file: "12.jpg", caption: "Staircase, white, effortless." },
    { file: "15.jpg", caption: "Mid-step, fully in style." },
    { file: "04.jpg", caption: "Calm energy, always." },
    { file: "13.jpg", caption: "Coke in hand. Of course." },

    { file: "14.jpg", caption: "Smile, wide, wink, relax." },
    { file: "06.jpg", caption: "Shades on. Main character energy." },
    { file: "16.jpg", caption: "Heels, print and a good pose." },
    { file: "08.jpg", caption: "Four poses, one calm vibe." }
  ],

  /* The 8 videos (files live in the videos/ folder: v1.mp4 ... v8.mp4).
     Type a caption between the quotes for each one. */
  videos: [
    { file: "v1.mp4", caption: "Moments in motion." },
    { file: "v2.mp4", caption: "Main character, on camera." },
    { file: "v3.mp4", caption: "Caught in the moment." },
    { file: "v4.mp4", caption: "Blink and you could miss the slay." },
    { file: "v5.mp4", caption: "Pure good energy." },
    { file: "v6.mp4", caption: "Short clip, big vibe." },
    { file: "v7.mp4", caption: "Effortless, as always." },
    { file: "v8.mp4", caption: "Naima, in motion." }
  ],

  /* Photos used for the Memory Match game (6 pairs) */
  matchPhotos: ["01.jpg", "02.jpg", "04.jpg", "07.jpg", "09.jpg", "12.jpg"],

  /* Photo used for the sliding puzzle (portrait photo works best) */
  puzzlePhoto: "02.jpg",

  /* Quiz: "answer" is the position of the correct option, counting from 0 */
  quiz: [
    { q: "Which drink can Naima never live without?",
      options: ["Coke", "Fanta", "Sprite", "Chapman"], answer: 0 },
    { q: "Which football club does she support?",
      options: ["Real Madrid", "Barcelona", "Arsenal", "Man United"], answer: 0 },
    { q: "Which K-pop group does she love?",
      options: ["BTS", "Blackpink", "Stray Kids", "Seventeen"], answer: 0 },
    { q: "Which activity does she enjoy?",
      options: ["Horse riding", "Swimming", "Hiking", "Skateboarding"], answer: 0 },
    { q: "What is her signature accessory?",
      options: ["Shades", "Wristwatch", "Cap", "Scarf pin"], answer: 0 },
    { q: "Which level is she moving to?",
      options: ["300", "100", "200", "400"], answer: 0 },
    { q: "What is the name of her perfume brand?",
      options: ["Paradise Blossoms", "Midnight Bloom", "Velvet Oud", "Rose Haven"], answer: 0 },
    { q: "Bonus: what is she always down for?",
      options: ["Pizza", "Shawarma", "Slush", "All of the above"], answer: 3 }
  ],

  quizResults: {
    top:  "Certified Naima expert. Shades on, Slay Queen!",
    mid:  "Not bad, but she's too iconic to know completely.",
    low:  "Time for more Coke and gist with the Queen."
  },

  /* The letter (blank line = new paragraph) */
  letter:
"Dear Naima,\n\n" +
"Happy 20th Birthday!\n\n" +
"I didn't have something special to give you for your birthday, so I decided to make this for you. Hope it makes you smile.\n\n" +
"Tutoring you taught me something. Some people need a week to learn what you pick up in a moment. You read a little, understand everything, and still score. That is a rare gift. Never downplay it.\n\n" +
"But what I respect most is your self-respect. You know your worth, you keep your circle small, you don't leave room for disrespect, and people respect you for it without you asking. Add your style and the way you run your perfume business, and you already carry yourself like someone far ahead of her age.\n\n" +
"My wishes for you: may Allah keep elevating you, protect your iman, and grant you good health and a long life. May He keep you happy, guide and shield you, and bless you with a righteous husband when the time comes. May you find khair wherever you find yourself. Ameen.\n\n" +
"Happy Birthday, Naima. Keep slaying, Slay Queen.\n\n" +
"— Ya Muhseen"
};
