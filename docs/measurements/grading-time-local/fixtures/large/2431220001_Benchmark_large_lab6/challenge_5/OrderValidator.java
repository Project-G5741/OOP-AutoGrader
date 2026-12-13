public class OrderValidator implements IOrderValidator {

    public OrderValidator() {
    }

    @Override
    public boolean isValid(Order order) {
        return order != null
                && order.getOrderId() != null
                && !order.getOrderId().isBlank()
                && order.getValue() > 0;
    }
}
