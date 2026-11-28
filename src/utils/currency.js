const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

export function numToWords(n) {
    if (n === 0) return 'Zero';
    if (n < 0) return 'Minus ' + numToWords(-n);
    const p = Math.floor(n), dec = Math.round((n - p) * 100);
    let w = '';
    const chunk = (v, label) => { if (v > 0) w += (w ? ' ' : '') + twoDigits(v) + ' ' + label; };
    const twoDigits = v => v < 20 ? ones[v] : tens[Math.floor(v / 10)] + (v % 10 ? ' ' + ones[v % 10] : '');
    
    if (p >= 10000000) chunk(Math.floor(p / 10000000), 'Crore');
    if (p >= 100000) chunk(Math.floor((p % 10000000) / 100000), 'Lakh');
    if (p >= 1000) chunk(Math.floor((p % 100000) / 1000), 'Thousand');
    if (p >= 100) chunk(Math.floor((p % 1000) / 100), 'Hundred');
    
    const rem = p % 100;
    if (rem > 0) w += (w ? ' and ' : '') + twoDigits(rem);
    if (!w) w = 'Zero';
    if (dec > 0) w += ' and ' + twoDigits(dec) + ' Paise';
    return 'Rupees ' + w + ' Only';
}
