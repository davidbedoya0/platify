/**
 * Calcula tabla de amortización usando sistema francés (cuota fija)
 * @param {Object} params
 * @param {number} params.balance - Saldo actual de la deuda
 * @param {number} params.annualRate - Tasa de interés anual (ej: 18.5 para 18.5%)
 * @param {number} [params.monthlyPayment] - Cuota mensual fija (para strategy fixed_payment)
 * @param {number} [params.targetMonths] - Plazo en meses (para strategy fixed_term)
 * @param {string} params.strategy - 'fixed_payment' | 'fixed_term' | 'minimum'
 * @param {number} [params.minPayment] - Pago mínimo mensual (para strategy minimum)
 * @returns {Array<{cuotaNum: number, fecha: string, cuotaTotal: number, interes: number, capital: number, saldo: number}>}
 */
export function calculateAmortization({ balance, annualRate, monthlyPayment, targetMonths, strategy, minPayment = 0 }) {
  if (!balance || balance <= 0) return []

  const monthlyRate = (annualRate || 0) / 100 / 12
  let payment

  if (strategy === 'fixed_term' && targetMonths > 0) {
    // Calcular cuota necesaria para pagar en N meses
    if (monthlyRate > 0) {
      payment = balance * (monthlyRate * Math.pow(1 + monthlyRate, targetMonths)) /
        (Math.pow(1 + monthlyRate, targetMonths) - 1)
    } else {
      payment = balance / targetMonths
    }
  } else if (strategy === 'minimum') {
    payment = minPayment || 0
    if (payment <= 0) return []
  } else {
    // fixed_payment
    payment = monthlyPayment || 0
    if (payment <= 0) return []
  }

  const schedule = []
  let saldo = balance
  let cuota = 0
  const startDate = new Date()
  const maxCuotas = 600 // Máximo 50 años para evitar loops infinitos

  while (saldo > 0.5 && cuota < maxCuotas) {
    cuota++
    const fecha = new Date(startDate.getFullYear(), startDate.getMonth() + cuota, 1)
    const interes = Math.round(saldo * monthlyRate)
    let cuotaTotal = Math.min(payment, saldo + interes)

    // Si el pago no cubre ni los intereses, la deuda nunca se paga
    if (cuotaTotal <= interes && strategy !== 'fixed_term') {
      // Agregar una entrada indicando que no es viable
      schedule.push({
        cuotaNum: cuota,
        fecha: fecha.toISOString().split('T')[0],
        cuotaTotal: Math.round(cuotaTotal),
        interes,
        capital: 0,
        saldo: Math.round(saldo),
      })
      break
    }

    const capital = Math.round(cuotaTotal - interes)
    saldo = Math.max(0, saldo - capital)

    schedule.push({
      cuotaNum: cuota,
      fecha: fecha.toISOString().split('T')[0],
      cuotaTotal: Math.round(cuotaTotal),
      interes,
      capital,
      saldo: Math.round(saldo),
    })
  }

  return schedule
}

/**
 * Calcula valor futuro con interés compuesto y aportes mensuales
 * @param {Object} params
 * @param {number} params.principal - Capital inicial
 * @param {number} params.monthlyContribution - Aporte mensual
 * @param {number} params.annualRate - Tasa anual esperada (ej: 12 para 12%)
 * @param {number} params.months - Horizonte en meses
 * @returns {{finalValue: number, totalContributed: number, totalInterest: number, schedule: Array}}
 */
export function calculateFutureValue({ principal = 0, monthlyContribution = 0, annualRate = 0, months = 12 }) {
  const monthlyRate = annualRate / 100 / 12
  let value = principal
  const schedule = [{ month: 0, value: Math.round(principal), contributed: principal, interest: 0 }]
  let totalContributed = principal

  for (let m = 1; m <= months; m++) {
    const interest = value * monthlyRate
    value = value + interest + monthlyContribution
    totalContributed += monthlyContribution
    schedule.push({
      month: m,
      value: Math.round(value),
      contributed: Math.round(totalContributed),
      interest: Math.round(value - totalContributed),
    })
  }

  return {
    finalValue: Math.round(value),
    totalContributed: Math.round(totalContributed),
    totalInterest: Math.round(value - totalContributed),
    schedule,
  }
}
