public class RectangleFactory extends ShapeFactory {

    @Override
    public Shape getShape() {
        return new Rectangle(1.0, 1.0);
    }
}
