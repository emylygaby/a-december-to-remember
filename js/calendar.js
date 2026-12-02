/* Calendar days in the trip's timezone, independent of the visitor's timezone. */
(() => {
  "use strict";
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo", year: "numeric", month: "numeric", day: "numeric"
  });
  const dayNumber = (year, month, day) => Date.UTC(year, month - 1, day) / 86400000;
  const firstDay = dayNumber(2026, 12, 26);
  const lastDay = dayNumber(2027, 1, 2);

  function getState(now = new Date()) {
    const parts = Object.fromEntries(formatter.formatToParts(now).map(part => [part.type, part.value]));
    const today = dayNumber(Number(parts.year), Number(parts.month), Number(parts.day));
    if (today < firstDay) {
      const days = firstDay - today;
      return { phase: "before", days, message: days === 1
        ? "Falta 1 dia para nossa aventura"
        : `Faltam ${days} dias para nossa aventura` };
    }
    return today <= lastDay
      ? { phase: "during", days: 0, message: "Nossa aventura já começou!" }
      : { phase: "after", days: 0, message: "Agora, ficam as nossas lembranças." };
  }
  globalThis.DecemberCalendar = Object.freeze({ getState });
})();
