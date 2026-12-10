export function formatSum(amount) {
  return `${Math.round(amount).toLocaleString('uz-UZ')} so'm`;
}

export function calculateOrderPrices(totalPrice) {
  const zakalat = Math.round(totalPrice * 0.4);
  const remaining = totalPrice - zakalat;
  return { totalPrice, zakalat, remaining };
}

export function calculateCancelRefund(zakalatAmount, adminReduced = false) {
  const feeRate = adminReduced ? 0.04 : 0.07;
  const fee = Math.round(zakalatAmount * feeRate);
  const masterComp = adminReduced ? Math.round(zakalatAmount * 0.01) : Math.round(zakalatAmount * 0.02);
  const platformFee = fee - masterComp;
  const refund = zakalatAmount - fee;
  return { fee, masterComp, platformFee, refund, feePercent: feeRate * 100 };
}

export function calculateMasterCommission(totalPrice) {
  const rate = totalPrice <= 5000000 ? 0.05 : 0.03;
  const commission = Math.round(totalPrice * rate);
  return { ratePercent: rate * 100, commission, net: totalPrice - commission };
}

export function calculateDailyCommission(totalPrice) {
  const rate = totalPrice <= 300000 ? 0.07 : 0.05;
  const commission = Math.round(totalPrice * rate);
  return { ratePercent: rate * 100, commission, net: totalPrice - commission };
}

export function getArrivalDate(queueDays) {
  const date = new Date();
  date.setDate(date.getDate() + queueDays);
  return date.toLocaleDateString('uz-UZ', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}
