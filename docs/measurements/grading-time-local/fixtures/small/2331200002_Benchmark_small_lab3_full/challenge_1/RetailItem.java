public class RetailItem {
    private double price;
    private int unitsOnHand;
    private String description;

    public RetailItem(String description, int unitsOnHand, double price) {
        this.description = description;
        this.unitsOnHand = unitsOnHand;
        this.price = price;
    }

    public double getPrice() {
        return price;
    }

    public int getUnitsOnHand() {
        return unitsOnHand;
    }

    public String getDescription() {
        return description;
    }

    public void setPrice(double price) {
        this.price = price;
    }

    public void setUnitsOnHand(int unitsOnHand) {
        this.unitsOnHand = unitsOnHand;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public void setUnitsOnHand(long unitsOnHand) {
        this.unitsOnHand = (int) Math.max(Integer.MIN_VALUE, Math.min(Integer.MAX_VALUE, unitsOnHand));
    }

    public String printPrice() {
        return String.format("$%.2f", price);
    }
}
