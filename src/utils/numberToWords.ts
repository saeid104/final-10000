/**
 * تبدیل اعداد به حروف فارسی برای فیش حقوقی و مبالغ ریالی/تومانی
 */

const ONES = ['', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نه'];
const TEENS = [
  'ده',
  'یازده',
  'دوازده',
  'سیزده',
  'چهارده',
  'پانزده',
  'شانزده',
  'هفده',
  'هجده',
  'نوزده',
];
const TENS = ['', '', 'بیست', 'سی', 'چهل', 'پنجاه', 'شصت', 'هفتاد', 'هشتاد', 'نود'];
const HUNDREDS = [
  '',
  'صد',
  'دویست',
  'سیصد',
  'چهارصد',
  'پانصد',
  'ششصد',
  'هفتصد',
  'هشتصد',
  'نهصد',
];
const SCALES = ['', 'هزار', 'میلیون', 'میلیارد', 'تریلیون'];

function convertThreeDigits(num: number): string {
  const parts: string[] = [];

  const h = Math.floor(num / 100);
  const remainder = num % 100;

  if (h > 0) {
    parts.push(HUNDREDS[h]);
  }

  if (remainder >= 10 && remainder < 20) {
    parts.push(TEENS[remainder - 10]);
  } else {
    const t = Math.floor(remainder / 10);
    const o = remainder % 10;
    if (t > 0) parts.push(TENS[t]);
    if (o > 0) parts.push(ONES[o]);
  }

  return parts.join(' و ');
}

export function numberToPersianWords(input: number): string {
  if (isNaN(input) || input === 0) return 'صفر';

  let num = Math.abs(Math.floor(input));
  const chunks: { value: number; scale: string }[] = [];
  let scaleIndex = 0;

  while (num > 0) {
    const chunk = num % 1000;
    if (chunk > 0) {
      chunks.unshift({ value: chunk, scale: SCALES[scaleIndex] || '' });
    }
    num = Math.floor(num / 1000);
    scaleIndex++;
  }

  const resultWords: string[] = [];
  for (const c of chunks) {
    const words = convertThreeDigits(c.value);
    if (words) {
      resultWords.push(c.scale ? `${words} ${c.scale}` : words);
    }
  }

  const res = resultWords.join(' و ');
  return input < 0 ? `منفی ${res}` : res;
}
