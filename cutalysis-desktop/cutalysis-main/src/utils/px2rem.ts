export default function px2rem(px: number, decimalPlaces = 4) {
    const baseFontSize = parseFloat(
      getComputedStyle(document.documentElement).fontSize
    ) || 16;
    
    const remValue = px / baseFontSize;
    const roundedValue = remValue.toFixed(decimalPlaces);
    return `${roundedValue}rem`;
  }