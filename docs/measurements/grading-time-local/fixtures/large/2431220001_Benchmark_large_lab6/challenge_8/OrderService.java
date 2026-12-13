import java.time.LocalDate;
import java.util.UUID;

public class OrderService {
    private String id;
    private LocalDate processDate;
    private Discount discount;
    private PaymentMethod payment;
    private DeliveryMethod delivery;

    public OrderService(Discount discount, PaymentMethod payment, DeliveryMethod delivery) {
        this.id = UUID.randomUUID().toString();
        this.discount = discount;
        this.payment = payment;
        this.delivery = delivery;
    }

    public void process(Order o) {
        double total = discount.execute(o.getSubTotal());
        payment.pay(total);
        delivery.process(o.getId());
        this.processDate = LocalDate.now();
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public LocalDate getProcessDate() {
        return processDate;
    }

    public void setProcessDate(LocalDate processDate) {
        this.processDate = processDate;
    }

    public Discount getDiscount() {
        return discount;
    }

    public void setDiscount(Discount discount) {
        this.discount = discount;
    }

    public PaymentMethod getPayment() {
        return payment;
    }

    public void setPayment(PaymentMethod payment) {
        this.payment = payment;
    }

    public DeliveryMethod getDelivery() {
        return delivery;
    }

    public void setDelivery(DeliveryMethod delivery) {
        this.delivery = delivery;
    }
}
