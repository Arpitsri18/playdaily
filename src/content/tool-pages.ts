/**
 * Search-focused copy for each tool page: unique title + meta description, a short
 * explanation, how-to steps, worked examples and FAQs (also emitted as FAQ structured data).
 * Keep titles under ~50 characters (the site name is appended) and descriptions at 120-160.
 */
export type ToolPageContent = {
  seoTitle: string;
  seoDescription: string;
  about: string[];
  howTo: string[];
  examples: string[];
  faq: { q: string; a: string }[];
};

export type RelatedLink = { slug: string; why: string };

export const TOOL_CONTENT: Record<string, ToolPageContent> = {
  "age-calculator": {
    seoTitle: "Age Calculator: Years, Months & Days",
    seoDescription: "Find your exact age in years, months and days, how many days old you are, and how long until your next birthday. Free and private; nothing is stored.",
    about: [
      "This age calculator works out how old you are today from your date of birth. Instead of one rounded number, it shows complete years, months and days, the total number of days you have lived, and a countdown to your next birthday including the weekday it falls on.",
      "Age is counted on the calendar: a month is completed on the same day-number each month. If a month is shorter than your birth day (for example, someone born on the 31st), that month is treated as complete on its last day. The calculation uses the date on your device and runs in your browser, so your date of birth is never sent anywhere or stored.",
    ],
    howTo: ["Pick your date of birth with the date picker, or type it in the format shown by your browser.", "Press Calculate age.", "Read your age in years, months and days, the total days lived, and the days until your next birthday."],
    examples: [
      "Born 15 May 1990 and checked on 4 December 2026: 36 years, 6 months and 19 days.",
      "Born 31 January 2000 and checked on 1 March 2000: 1 month and 1 day, because the first month is complete on 29 February.",
      "Born 1 January 2000 and checked on 1 January 2001: 366 days lived, since 2000 was a leap year.",
      "Checking an eligibility rule such as a school admission cut-off? This tool always uses today's date, so for a cut-off date work out the age on that date yourself.",
    ],
    faq: [
      { q: "How is age calculated in years, months and days?", a: "Count the complete years from your birth date, then the complete months after that, then the remaining days. A year or month is complete when you reach the same day-number again." },
      { q: "What if I was born on 29 February?", a: "Your age follows the calendar as described above. In years that are not leap years, this tool counts your next birthday as 1 March. Some places treat 28 February as the legal birthday, so check the local rule for official purposes." },
      { q: "Can I find my age on a past or future date?", a: "Not with this tool: it always calculates as of today's date on your device. For official forms that ask for age on a particular date, compare that date with your date of birth." },
      { q: "Why does another calculator show a slightly different result?", a: "Some calculators divide the total number of days by 365.25, which can be off by a day or so around birthdays. This one counts real calendar dates." },
      { q: "Is my date of birth stored?", a: "No. The calculation happens in your browser and nothing is uploaded or saved." },
    ],
  },
  "percentage-calculator": {
    seoTitle: "Percentage Calculator: % of, % Change & More",
    seoDescription: "Calculate X% of Y, find what percent one number is of another, and work out percentage increase or decrease. Free percentage calculator with worked examples.",
    about: [
      "Three everyday percentage questions are answered on one page: What is X% of Y? X is what percent of Y? And what is the percentage change from X to Y? Results update as you type, and edge cases such as dividing by zero are explained instead of showing an error.",
      "A percentage is a fraction out of 100, so the formulas are short. Part = percent ÷ 100 × whole. Percent = part ÷ whole × 100. Percentage change = (new − old) ÷ old × 100. Change is always measured against the starting value, which is why a rise from 50 to 75 is +50% while a fall from 75 back to 50 is only −33.3%.",
    ],
    howTo: ["Choose the calculator that matches your question.", "Enter the two numbers. Decimals and negative numbers are fine.", "Read the result underneath. Change the numbers to see it update instantly."],
    examples: [
      "15% of 840 = 126, for example a 15% tip on a restaurant bill.",
      "45 is 75% of 60, for example an exam score of 45 out of 60.",
      "A salary going from 40,000 to 44,000 is a 10% increase.",
      "A price going from 1,200 to 900 is a 25% decrease.",
      "Percent versus percentage points: if an interest rate rises from 4% to 5%, that is 1 percentage point but a 25% increase.",
    ],
    faq: [
      { q: "How do I calculate a percentage of a number?", a: "Multiply the number by the percentage and divide by 100. For 20% of 150: 150 × 20 ÷ 100 = 30." },
      { q: "How do I calculate percentage increase or decrease?", a: "Subtract the old value from the new value, divide by the old value, and multiply by 100. A positive answer is an increase and a negative answer is a decrease." },
      { q: "Why doesn't +50% followed by −50% return to the start?", a: "Because each change is measured against a different base. 100 plus 50% is 150, and 50% of 150 is 75, which is 25 below where you started." },
      { q: "What is the difference between percent and percentage points?", a: "Percentage points are the plain difference between two percentages (4% to 5% is 1 point). Percent change compares them proportionally (4% to 5% is a 25% rise)." },
      { q: "How do I find the original price before a discount?", a: "Divide the final price by (1 − discount ÷ 100). If an item costs 800 after 20% off, the original price was 800 ÷ 0.8 = 1,000." },
      { q: "Why can't it calculate a change from zero?", a: "A percentage change from 0 is undefined because you can't divide by zero. The calculator tells you so instead of showing a misleading number." },
    ],
  },
  "word-counter": {
    seoTitle: "Word Counter: Words, Characters & Reading Time",
    seoDescription: "Count words, characters, sentences and paragraphs instantly and see reading time. A free word counter that runs in your browser; your text is never uploaded.",
    about: [
      "Paste or type text and the counts update live: words, characters with and without spaces, sentences, paragraphs and estimated reading time. It is useful for essays with a word limit, social posts, meta descriptions, product listings and text messages.",
      "Words are groups of characters separated by spaces or line breaks, so \"well-known\" counts as one word and \"3.5\" as one. Every character, including spaces, counts once, although some complex emoji made of several symbols may count as more than one. Sentences are counted by their . ! or ? endings, so an abbreviation such as \"Dr.\" can add an extra sentence. A paragraph is a block of text separated by a blank line. Reading time assumes about 238 words per minute, a commonly cited average for adults reading silently.",
    ],
    howTo: ["Type or paste your text into the box.", "Read the counts underneath. They update as you edit.", "Use Clear text to start again."],
    examples: [
      "A 1,000-word essay takes about 4 minutes 12 seconds to read at 238 words per minute.",
      "Search engines usually shorten meta descriptions at roughly 150–160 characters, so check yours here before publishing.",
      "A single text message can hold 160 characters when it uses only the basic GSM character set; emoji and some non-Latin scripts reduce that to 70 per message.",
      "Standard accounts on X can post up to 280 characters.",
    ],
    faq: [
      { q: "How does the word counter count words?", a: "It splits your text wherever there is a space, tab or line break and counts the pieces. Hyphenated words and numbers with decimals count as one word." },
      { q: "Does it show characters with and without spaces?", a: "Yes, both are shown separately, which matters because some limits include spaces and others don't." },
      { q: "How accurate is the reading time?", a: "It is an estimate based on 238 words per minute. Dense or technical text usually takes longer, and skim-reading takes less." },
      { q: "Does it work for other languages?", a: "Languages that separate words with spaces, such as English, Hindi and Spanish, work well. Chinese and Japanese are written without spaces between words, so the word count won't be meaningful, but the character count still is." },
      { q: "Why does Microsoft Word or Google Docs show a different count?", a: "Programs differ in how they treat dashes, slashes and numbers. A difference of a few words is normal." },
      { q: "Is my text saved or uploaded?", a: "No. Everything runs in your browser and your text never leaves your device." },
    ],
  },
  "qr-code-generator": {
    seoTitle: "Free QR Code Generator (Download PNG)",
    seoDescription: "Create a QR code from any text or URL in seconds. Choose the size and error correction, then download a PNG or copy the image. Free, private, no sign-up.",
    about: [
      "A QR (Quick Response) code is a square barcode that phones can scan to open a link, show text, join Wi-Fi or save a contact. This generator turns whatever you type into a crisp QR code image you can download as a PNG or copy straight into a document or chat.",
      "Everything happens in your browser: the text you enter is never uploaded. The codes are static, so they never expire and don't depend on our website: once you've saved the image it works forever.",
    ],
    howTo: ["Type or paste a URL or any text into the box.", "Pick an image size. 512 px suits most uses; choose 1024 px for printing.", "Choose an error-correction level. Medium is a good default.", "Click Download PNG, or Copy image to paste it elsewhere."],
    examples: [
      "Link to your website: https://example.com",
      "Plain message: \"Welcome! Wi-Fi password is on the fridge.\"",
      "Phone number: tel:+911234567890 (scanning offers to call)",
      "Wi-Fi login: WIFI:T:WPA;S:MyNetwork;P:MyPassword;; (scanning offers to join the network)",
    ],
    faq: [
      { q: "Do the QR codes expire?", a: "No. These are static QR codes: the data is stored in the pattern itself, so they keep working as long as the content you encoded (such as a website) exists." },
      { q: "Is my text sent to a server?", a: "No. The QR code is generated entirely in your browser." },
      { q: "What does error correction do?", a: "It adds redundancy so the code can still be read if part of it is dirty, damaged or covered by a logo. Low recovers about 7% damage, Medium 15%, Quartile 25% and High 30%. Higher levels make the pattern denser." },
      { q: "How big should I print a QR code?", a: "As a rule of thumb at least 2 cm (about 0.8 inch) per side, with a blank margin around it. Always scan the printed code with a phone before printing a large batch." },
      { q: "Can I use the codes commercially?", a: "Yes. QR codes you create here are free to use on flyers, menus, packaging and websites." },
    ],
  },
  "password-generator": {
    seoTitle: "Strong Random Password Generator",
    seoDescription: "Generate strong, random passwords with custom length, symbols, numbers and letters. Uses your browser's secure randomness. Free and nothing is stored.",
    about: [
      "Weak and reused passwords are one of the most common ways accounts get hacked. This generator creates truly random passwords using your browser's cryptographically secure random number generator (the Web Crypto API), the same source used by security software, not the predictable Math.random().",
      "The password is created on your device and never sent anywhere. Length matters most: each extra character multiplies the number of guesses an attacker needs. The strength meter shows an entropy estimate in bits to help you choose.",
    ],
    howTo: ["Set the length with the slider or type a number (16 or more is recommended).", "Tick the character types you want: uppercase, lowercase, numbers and symbols.", "Optionally avoid look-alike characters such as O/0 and l/1 if you'll type it by hand.", "Press Copy password and save it in a password manager."],
    examples: [
      "16 characters using all four sets is about 102 bits of entropy, far beyond practical brute-force attacks.",
      "A 12-character lowercase-only password is only about 56 bits. Adding capitals, numbers and symbols raises it to about 77 bits.",
      "Some sites forbid symbols: untick Symbols and increase the length to compensate.",
    ],
    faq: [
      { q: "Is this password generator safe to use?", a: "Yes. Passwords are generated locally in your browser using crypto.getRandomValues. Nothing is transmitted, logged or stored, and the page works without any account." },
      { q: "How long should my password be?", a: "At least 14-16 characters for important accounts. Longer is better, and unique passwords for every site matter even more than complexity." },
      { q: "Do I need symbols?", a: "Not necessarily. A long random password without symbols can be stronger than a short one with them. Use symbols when the site allows them, or add length when it doesn't." },
      { q: "How do I remember a random password?", a: "You don't have to. Use a reputable password manager to store it, and turn on two-step verification wherever possible." },
      { q: "Why avoid look-alike characters?", a: "Characters like O and 0 or l and 1 are easy to confuse when you have to read or type a password manually. Excluding them removes that risk at a small cost in strength." },
    ],
  },
  "unit-converter": {
    seoTitle: "Unit Converter: Length, Weight, Temperature",
    seoDescription: "Convert length, weight, temperature, speed and data storage units instantly. Miles to km, kg to lb, °C to °F, MB to GB and more. Free, fast and accurate.",
    about: [
      "This converter handles the five conversions people search for most: length, weight, temperature, speed and digital storage. Pick a category, enter a value and choose the units. The result updates instantly, and you can open the full table to see your value in every unit at once.",
      "Conversions use exact international definitions (for example 1 inch = 2.54 cm and 1 pound = 0.45359237 kg), so results are accurate to many digits and rounded only for display.",
    ],
    howTo: ["Choose a category such as Length or Temperature.", "Type the value you want to convert.", "Select the unit to convert from and the unit to convert to. Use Swap to reverse them.", "Open \"See … in every unit\" to compare all units at once."],
    examples: [
      "5 miles = 8.0467 kilometres",
      "70 kg = 154.32 pounds",
      "100 °C = 212 °F and -40 °C = -40 °F",
      "100 km/h = 62.137 mph",
      "1 GiB = 1.0737 GB, which is why a \"500 GB\" drive shows about 465 GiB on many computers",
    ],
    faq: [
      { q: "What's the difference between GB and GiB?", a: "GB (gigabyte) means 1,000,000,000 bytes, as used by drive makers. GiB (gibibyte) means 1,073,741,824 bytes (1024³), which some operating systems display as GB. Both are available here." },
      { q: "How do I convert Celsius to Fahrenheit?", a: "Multiply by 9/5 and add 32: °F = °C × 9/5 + 32. For example, 25 °C is 77 °F." },
      { q: "Are the conversions exact?", a: "Length, weight and speed use exact definitions where they exist. Displayed results are rounded to 8 significant digits." },
      { q: "Can it convert negative temperatures?", a: "Yes. Any temperature at or above absolute zero (-273.15 °C, -459.67 °F, 0 K) is supported." },
    ],
  },
  "bmi-calculator": {
    seoTitle: "BMI Calculator (Metric & Imperial)",
    seoDescription: "Calculate your Body Mass Index from height and weight in cm/kg or ft/in/lb. See your WHO category and healthy weight range instantly. Free and private.",
    about: [
      "Body Mass Index (BMI) compares your weight with your height: BMI = weight in kilograms ÷ height in metres squared. It is a quick screening number that helps show whether weight might be affecting health risk.",
      "Your result is placed into the World Health Organization adult categories: underweight (below 18.5), normal weight (18.5–24.9), overweight (25–29.9) and obesity (30 or above). We also show the weight range that corresponds to a healthy BMI at your height.",
    ],
    howTo: ["Choose Metric or Imperial units.", "Enter your height and weight.", "Read your BMI, category and healthy weight range. The result updates as you type."],
    examples: ["70 kg at 175 cm: BMI 22.9 (normal weight). Healthy range for 175 cm is about 56.7–76.3 kg.", "154 lb at 5 ft 9 in: BMI 22.7 (normal weight).", "95 kg at 170 cm: BMI 32.9 (obesity, class I)."],
    faq: [
      { q: "How is BMI calculated?", a: "Divide your weight in kilograms by the square of your height in metres. In imperial units the calculator converts to metric first, so the result is the same either way." },
      { q: "What is a healthy BMI?", a: "For most adults the WHO considers 18.5 to 24.9 the normal range." },
      { q: "Is BMI accurate for everyone?", a: "No. BMI doesn't distinguish muscle from fat, and it doesn't reflect age, sex, ethnicity or where fat is stored. Athletes can have a high BMI while being healthy. Use it as a starting point, not a diagnosis." },
      { q: "Can children use this calculator?", a: "This tool uses adult categories (18+). For children and teenagers BMI is interpreted using age- and sex-specific growth charts, so ask a doctor." },
    ],
  },
  "discount-calculator": {
    seoTitle: "Discount Calculator: Final Price & Savings",
    seoDescription: "Find the sale price and how much you save after a percentage discount. Enter the original price and discount % to get the final price instantly. Free.",
    about: [
      "Shopping a sale? Enter the original price and the percentage off to see exactly what you'll pay and how much you save. Use the quick buttons for common discounts like 10%, 20% or 50%, and pick the currency symbol you need.",
      "The calculation is: savings = price × discount ÷ 100, and final price = price − savings. Amounts are rounded to the nearest cent or paisa.",
    ],
    howTo: ["Enter the original price.", "Type the discount percentage or tap a quick button.", "Read your savings and the final price."],
    examples: ["₹2,499 with 20% off: you save ₹499.80 and pay ₹1,999.20.", "$80 with 25% off: you save $20.00 and pay $60.00.", "Two discounts don't add up: 20% off followed by another 10% off equals 28% in total, not 30%."],
    faq: [
      { q: "How do I calculate a discount?", a: "Multiply the price by the discount percentage and divide by 100 to get the amount saved, then subtract it from the price." },
      { q: "How do I work out the percentage discount from two prices?", a: "Use our Percentage Calculator's \"percentage change\" mode: enter the old price and the new price." },
      { q: "Does this include tax?", a: "No. It works on the price you enter. If tax applies, add it separately, for example with our GST Calculator." },
    ],
  },
  "gst-calculator": {
    seoTitle: "GST Calculator (Add or Remove GST)",
    seoDescription: "Calculate GST in India: add GST to a price or remove it from a GST-inclusive amount, with CGST, SGST and total breakdown. Presets for 3%, 5%, 18% and 40%.",
    about: [
      "Goods and Services Tax (GST) is charged on most goods and services in India. This calculator works both ways: add GST to a pre-tax price (exclusive), or separate the GST already included in a final price (inclusive).",
      "For intra-state sales the GST is split equally into CGST (central) and SGST/UTGST (state or union territory). For inter-state sales the full amount is charged as IGST. Pick a common rate with one tap or type any custom rate.",
    ],
    howTo: ["Choose Add GST or Remove GST.", "Enter the amount and select the GST rate.", "Read the net amount, CGST, SGST, total GST and the final total."],
    examples: ["Add 18% GST to ₹10,000: GST ₹1,800 (CGST ₹900 + SGST ₹900), total ₹11,800.", "Remove 18% GST from ₹11,800: net amount ₹10,000, GST ₹1,800.", "Remove 5% GST from ₹1,000: net amount ₹952.38, GST ₹47.62."],
    faq: [
      { q: "How do I calculate GST?", a: "To add GST: GST = amount × rate ÷ 100, total = amount + GST. To remove GST from an inclusive price: net = total ÷ (1 + rate ÷ 100), and GST = total − net." },
      { q: "What are the current GST rates?", a: "Since the 2025 reform most goods and services fall under the 5% and 18% slabs, with 40% for a few categories and special rates such as 3% for items like gold. The right rate depends on the item, so check the official GST rate list or ask your accountant." },
      { q: "What is the difference between CGST, SGST and IGST?", a: "For a sale within one state, GST is split into CGST (to the central government) and SGST (to the state). For a sale between states, the whole GST is charged as IGST." },
      { q: "Is this tax advice?", a: "No. It's a calculator for estimates. Rules, rates and exemptions can change, so verify with an official source or a professional for filings." },
    ],
  },
  "typing-speed-test": {
    seoTitle: "Typing Speed Test (WPM & Accuracy)",
    seoDescription: "Test your typing speed in 30, 60 or 120 seconds. Get your words per minute (WPM), accuracy and errors instantly. Free typing test, no sign-up.",
    about: [
      "How fast can you type? Start typing the passage and the timer begins with your first key. When time is up (or you finish the passage) you'll see your net words per minute, accuracy, number of errors and a ranking.",
      "Speed follows the standard method used by typing tests: one \"word\" is five characters, so WPM = (correct characters ÷ 5) ÷ minutes. Only correctly typed characters count towards your net WPM, so mistakes lower your score. Pasting is disabled to keep the test fair.",
    ],
    howTo: ["Choose a duration: 30, 60 or 120 seconds.", "Click the typing box and start typing the passage exactly as shown. The timer starts automatically.", "Green letters are correct and red are mistakes.", "See your results, then press Try again for a new passage."],
    examples: ["300 correct characters in 60 seconds = 60 WPM.", "Typing 250 characters with 10 mistakes gives 96% accuracy.", "A commonly cited average is around 40 WPM, and professional typists often reach 65–75 WPM."],
    faq: [
      { q: "How is WPM calculated?", a: "Net WPM = (number of correct characters ÷ 5) ÷ time in minutes. Gross WPM counts every character you typed, including mistakes." },
      { q: "What is a good typing speed?", a: "Around 40 WPM is a commonly cited average. 60+ WPM is fast for everyday work, and 80+ WPM is excellent. Accuracy matters as much as speed." },
      { q: "How do I improve my typing speed?", a: "Practise a little every day, keep your eyes on the screen, use all your fingers, and aim for accuracy first. Speed comes naturally once you stop making errors." },
      { q: "Is my score saved?", a: "Your personal best is stored only on your own device. We don't collect your scores." },
    ],
  },
  "case-converter": {
    seoTitle: "Case Converter: Upper, Lower, Title, Sentence",
    seoDescription: "Convert text to UPPERCASE, lowercase, Title Case or Sentence case in one click. Free online case converter, copy the result instantly. Nothing is uploaded.",
    about: [
      "Fixing capitalisation by hand is slow. Paste your text, choose a style, and copy the converted result. It handles multiple lines and paragraphs and keeps your spacing and line breaks.",
      "Title Case follows common style rules: small words such as \"a\", \"of\" and \"the\" stay lowercase unless they're first or last. Sentence case capitalises the start of every sentence and the pronoun \"I\". Everything runs in your browser.",
    ],
    howTo: ["Paste or type your text into the first box.", "Choose UPPERCASE, lowercase, Title Case or Sentence case.", "Click Copy result to copy the converted text."],
    examples: ["the quick brown fox → Title Case: The Quick Brown Fox", "HELLO. THIS IS LOUD! → Sentence case: Hello. This is loud!", "a tale of two cities → Title Case: A Tale of Two Cities", "Make Me Quiet → lowercase: make me quiet"],
    faq: [
      { q: "What is the difference between Title Case and Sentence case?", a: "Title Case capitalises the main words (\"The Lord of the Rings\"). Sentence case only capitalises the first word of each sentence and proper \"I\" (\"The lord of the rings is long.\")." },
      { q: "Does it work with other languages?", a: "Yes. Accented letters and non-English alphabets that have upper and lower case are supported. Title-case small-word rules are for English." },
      { q: "Will proper nouns stay capitalised in sentence case?", a: "Sentence case lowercases everything except sentence starts and the word \"I\", so names like London become london. Re-capitalise names afterwards if needed." },
      { q: "Is my text stored?", a: "No. Conversion happens in your browser and nothing is uploaded." },
    ],
  },
};

/** Contextual "related tools" links, each with a reason a visitor would genuinely want the next tool. */
export const RELATED: Record<string, RelatedLink[]> = {
  "age-calculator": [{ slug: "bmi-calculator", why: "Another personal calculator: see where your height and weight put you on the BMI scale." }],
  "percentage-calculator": [
    { slug: "discount-calculator", why: "Turn a percentage off into the final sale price and the amount you save." },
    { slug: "gst-calculator", why: "GST is a percentage too: add it to a price or take it out of a total." },
  ],
  "word-counter": [
    { slug: "case-converter", why: "Fix capitalisation in the text you just counted: Title Case, Sentence case and more." },
    { slug: "typing-speed-test", why: "Curious how long it would take you to type it? Check your words per minute." },
  ],
  "qr-code-generator": [{ slug: "word-counter", why: "QR codes hold a limited amount of text: count characters before you generate." }],
  "password-generator": [{ slug: "qr-code-generator", why: "Sharing a Wi-Fi password? Put it in a QR code that guests can scan." }],
  "unit-converter": [{ slug: "bmi-calculator", why: "BMI works in kilograms and metres: convert pounds and feet first, or use its imperial mode." }],
  "bmi-calculator": [
    { slug: "unit-converter", why: "Convert height and weight between metric and imperial units." },
    { slug: "age-calculator", why: "BMI categories are for adults, so check your exact age." },
  ],
  "discount-calculator": [
    { slug: "percentage-calculator", why: "Work out the discount percentage from an old and a new price." },
    { slug: "gst-calculator", why: "Add GST to the discounted price to see what you will actually pay." },
  ],
  "gst-calculator": [
    { slug: "discount-calculator", why: "Apply a discount first, then add GST to the reduced price." },
    { slug: "percentage-calculator", why: "Check a tax or margin percentage between any two amounts." },
  ],
  "typing-speed-test": [{ slug: "word-counter", why: "Paste something you wrote to count its words and see how long it takes to read." }],
  "case-converter": [{ slug: "word-counter", why: "Count the words and characters of your converted text." }],
};
