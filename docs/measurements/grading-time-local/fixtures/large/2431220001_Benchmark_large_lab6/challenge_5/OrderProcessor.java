public class OrderProcessor {
    private IOrderValidator validator;
    private IPaymentProcessor paymentProcessor;
    private IShippingService shippingService;

    public OrderProcessor(IOrderValidator validator, IPaymentProcessor paymentProcessor, IShippingService shippingService) {
        this.validator = validator;
        this.paymentProcessor = paymentProcessor;
        this.shippingService = shippingService;
    }

    public void process(Order order) {
        if (!validator.isValid(order)) {
            System.out.println("Order is invalid and was not processed");
            return;
        }
        paymentProcessor.processPayment(order);
        shippingService.ship(order);
    }
}
