window.PaddleBillingV1 = {
  Initialized: false,
  Environment: { set() {} },
  Initialize(options) {
    this.Initialized = true;
    window.paddleStub = { options, checkouts: [] };
  },
  Update(options) {
    window.paddleStub.options = options;
  },
  async PricePreview({ items }) {
    const lineItems = items.map((item) => ({
      price: { id: item.priceId, billingCycle: { interval: "month", frequency: 1 } },
      formattedTotals: { total: "€12.00" },
    }));
    return { data: { details: { lineItems } } };
  },
  Checkout: {
    open(input) {
      window.paddleStub.checkouts.push(input);
    },
  },
};
