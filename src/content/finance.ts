import type { LearningPath } from "./types";

export const financePath: LearningPath = {
  id: "money-basics",
  title: { en: "Make your money last the month", es: "Haz que tu dinero dure el mes" },
  tagline: {
    en: "Learn percentages and planning by building a real monthly budget.",
    es: "Aprende porcentajes y planificación creando un presupuesto mensual real.",
  },
  domain: "finance",
  level: { en: "Beginner", es: "Principiante" },
  hours: 2,
  skills: [
    {
      id: "fin-budget",
      label: { en: "Plan a monthly budget", es: "Planificar un presupuesto mensual" },
      why: { en: "A simple plan shows you what you can spend before the month starts.", es: "Un plan sencillo te muestra cuánto puedes gastar antes de que empiece el mes." },
    },
    {
      id: "fin-percent",
      label: { en: "Use percentages for real choices", es: "Usar porcentajes en decisiones reales" },
      why: { en: "Percentages help you compare prices, savings and small loans.", es: "Los porcentajes te ayudan a comparar precios, ahorros y préstamos pequeños." },
    },
    {
      id: "fin-save",
      label: { en: "Save for a goal", es: "Ahorrar para una meta" },
      why: { en: "A small savings plan helps you handle surprises without borrowing.", es: "Un plan de ahorro pequeño te ayuda con imprevistos sin pedir prestado." },
    },
  ],
  stages: [
    {
      id: "fin-stage-1",
      title: { en: "Plan your month", es: "Planifica tu mes" },
      summary: { en: "Use real numbers to plan a month.", es: "Usa números reales para planificar un mes." },
      project: {
        id: "money-monthly-budget",
        title: { en: "My monthly budget", es: "Mi presupuesto mensual" },
        problem: {
          en: "Your money runs out before the month ends, and you are not sure why.",
          es: "Tu dinero se acaba antes de terminar el mes y no sabes por qué.",
        },
        objective: {
          en: "List your income and costs, then make a plan that covers needs and savings.",
          es: "Anota tus ingresos y gastos, y crea un plan que cubra necesidades y ahorro.",
        },
        deliverable: {
          en: "A one-page monthly budget with totals and one savings goal.",
          es: "Un presupuesto mensual de una página con totales y una meta de ahorro.",
        },
        milestones: [
          {
            id: "fin-m1",
            title: { en: "Know where your money goes", es: "Sabe a dónde va tu dinero" },
            minutes: 20,
            skills: ["fin-budget"],
            building: { en: "List your income and main costs with real numbers.", es: "Anota tus ingresos y gastos principales con números reales." },
            problem: {
              en: "You get money once a month, but it runs out early. How can you see where it goes?",
              es: "Recibes dinero una vez al mes, pero se acaba pronto. ¿Cómo puedes ver a dónde va?",
            },
            activation: [
              { en: "What do you spend money on each week?", es: "¿En qué gastas dinero cada semana?" },
              { en: "Which cost is hard to change?", es: "¿Qué gasto es difícil de cambiar?" },
            ],
            theory: [
              {
                heading: { en: "Income and expenses", es: "Ingresos y gastos" },
                body: {
                  en: "Income is money that comes in. Expenses are money that goes out. A budget is just two lists and two totals. When income is larger than expenses, you can save. When expenses are larger, you need to change something.",
                  es: "Los ingresos son el dinero que entra. Los gastos son el dinero que sale. Un presupuesto son solo dos listas y dos totales. Cuando los ingresos son mayores que los gastos, puedes ahorrar. Cuando los gastos son mayores, necesitas cambiar algo.",
                },
                example: "Income: 200\nFood: 80\nTransport: 30\nTotal expenses: 110\nLeft for savings: 90",
              },
            ],
            guided: [
              { en: "Write your total income for one month.", es: "Escribe tu ingreso total de un mes." },
              { en: "List three costs that happen every month.", es: "Anota tres gastos que ocurren cada mes." },
              { en: "Add the costs and compare the total with your income.", es: "Suma los gastos y compara el total con tus ingresos." },
            ],
            handsOn: {
              language: "worksheet",
              instructions: {
                en: "Complete the budget template with real numbers. Write your income, three expenses and the totals.",
                es: "Completa la plantilla con números reales. Escribe tus ingresos, tres gastos y los totales.",
              },
              starter: "Income / Ingresos:\n\nExpense 1 / Gasto 1:\nExpense 2 / Gasto 2:\nExpense 3 / Gasto 3:\n\nTotal expenses / Total de gastos:\nLeft for savings / Queda para ahorro:\n",
              solution: "Income / Ingresos: 200\nFood / Comida: 80\nTransport / Transporte: 30\nOther / Otros: 20\nTotal expenses / Total de gastos: 130\nLeft for savings / Queda para ahorro: 70",
              checks: [
                { id: "fin-m1-a", label: { en: "You listed income and expenses", es: "Anotaste ingresos y gastos" }, kind: "min_words", value: "10" },
                { id: "fin-m1-b", label: { en: "You included totals", es: "Incluiste totales" }, kind: "regex", value: "total|Total|Ingreso|Income" },
                { id: "fin-m1-c", label: { en: "You made a calculation", es: "Hiciste un cálculo" }, kind: "regex", value: "[0-9]" },
              ],
            },
            criteria: [
              { en: "The numbers are real or close to your life.", es: "Los números son reales o cercanos a tu vida." },
              { en: "You added the expenses.", es: "Sumaste los gastos." },
            ],
            reflection: [
              { en: "What did you learn about where your money goes?", es: "¿Qué aprendiste sobre a dónde va tu dinero?" },
              { en: "What cost could you change first?", es: "¿Qué gasto podrías cambiar primero?" },
            ],
            hints: [
              { en: "Start with one month, not a whole year.", es: "Empieza con un mes, no con un año entero." },
              { en: "Include small costs too. They add up.", es: "Incluye también los gastos pequeños. Suman mucho." },
              { en: "Add the expenses line by line.", es: "Suma los gastos línea por línea." },
              { en: "Check if income minus expenses is positive.", es: "Revisa si ingresos menos gastos da un número positivo." },
            ],
            offline: true,
          },
          {
            id: "fin-m2",
            title: { en: "Plan for savings and surprises", es: "Planea ahorros e imprevistos" },
            minutes: 25,
            skills: ["fin-budget", "fin-percent", "fin-save"],
            building: { en: "Use a simple percentage rule and choose one savings goal.", es: "Usa una regla sencilla de porcentajes y elige una meta de ahorro." },
            problem: {
              en: "An unexpected cost appears. How can a small savings plan protect you?",
              es: "Aparece un gasto inesperado. ¿Cómo puede protegerte un plan pequeño de ahorro?",
            },
            activation: [
              { en: "What is one surprise cost that could happen?", es: "¿Cuál es un gasto inesperado que podría pasar?" },
              { en: "How much could you save each week?", es: "¿Cuánto podrías ahorrar cada semana?" },
            ],
            theory: [
              {
                heading: { en: "A simple 50 / 30 / 20 guide", es: "Una guía sencilla 50 / 30 / 20" },
                body: {
                  en: "Some people use 50% for needs, 30% for wants and 20% for savings. This is a guide, not a rule. If your income is low, start with any small percentage you can keep. To find a percentage, divide the part by the total and multiply by 100.",
                  es: "Algunas personas usan 50% para necesidades, 30% para gustos y 20% para ahorro. Es una guía, no una regla. Si tu ingreso es bajo, empieza con cualquier porcentaje pequeño que puedas mantener. Para encontrar un porcentaje, divide la parte entre el total y multiplica por 100.",
                },
                example: "Income: 200\nNeeds (50%): 100\nWants (30%): 60\nSavings (20%): 40",
              },
            ],
            guided: [
              { en: "Pick one savings goal and its cost.", es: "Elige una meta de ahorro y su costo." },
              { en: "Choose a small percentage to save each month.", es: "Elige un porcentaje pequeño para ahorrar cada mes." },
              { en: "Write how many months it will take.", es: "Escribe cuántos meses tomará." },
            ],
            handsOn: {
              language: "worksheet",
              instructions: {
                en: "Write your savings goal, the percentage you choose and your plan for a surprise cost.",
                es: "Escribe tu meta de ahorro, el porcentaje que eliges y tu plan para un gasto inesperado.",
              },
              starter: "Savings goal / Meta de ahorro:\nCost / Costo:\nI will save / Ahorraré (%):\nPlan for a surprise / Plan para un imprevisto:\n",
              solution: "Savings goal / Meta de ahorro: Repair a phone\nCost / Costo: 60\nI will save / Ahorraré (%): 15%\nPlan for a surprise / Plan para un imprevisto: Keep 10 in a separate envelope each week.",
              checks: [
                { id: "fin-m2-a", label: { en: "You wrote a savings goal", es: "Escribiste una meta de ahorro" }, kind: "regex", value: "[Ss]avings|[Aa]horro|meta" },
                { id: "fin-m2-b", label: { en: "You used a percentage", es: "Usaste un porcentaje" }, kind: "regex", value: "[0-9]+\\s*%" },
                { id: "fin-m2-c", label: { en: "You wrote a useful plan", es: "Escribiste un plan útil" }, kind: "min_words", value: "18" },
              ],
            },
            criteria: [
              { en: "The goal is specific.", es: "La meta es específica." },
              { en: "The plan is possible with your income.", es: "El plan es posible con tus ingresos." },
            ],
            reflection: [
              { en: "How can saving a small amount help you in real life?", es: "¿Cómo puede ayudarte en la vida real ahorrar una cantidad pequeña?" },
              { en: "What would you change if money is very tight?", es: "¿Qué cambiarías si el dinero es muy escaso?" },
            ],
            hints: [
              { en: "Choose a goal you can reach in three to six months.", es: "Elige una meta que puedas lograr en tres a seis meses." },
              { en: "A percentage can be small. 5% is a real start.", es: "Un porcentaje puede ser pequeño. 5% es un inicio real." },
              { en: "Write the cost and the monthly amount.", es: "Escribe el costo y la cantidad mensual." },
              { en: "Example: save 20% of 200 is 40 per month.", es: "Ejemplo: ahorrar 20% de 200 es 40 al mes." },
            ],
            offline: true,
          },
        ],
      },
    },
  ],
};
