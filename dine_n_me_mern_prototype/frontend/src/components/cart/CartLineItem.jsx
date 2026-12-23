import { formatCurrency } from "../../utils/currency";

function CartLineItem({ item, onQuantityChange, onRemove }) {
  return (
    <li className="cart-line">
      <img src={item.image} alt={item.name} />
      <div className="cart-line-details">
        <strong>{item.name}</strong>
        <span>{formatCurrency(item.price)} each</span>
        <div className="qty-pill">
          <button type="button" aria-label={`Decrease ${item.name} quantity`} onClick={() => onQuantityChange(item.quantity - 1)}>−</button>
          <span>{item.quantity}</span>
          <button type="button" aria-label={`Increase ${item.name} quantity`} onClick={() => onQuantityChange(item.quantity + 1)}>+</button>
        </div>
      </div>
      <div className="cart-line-total">
        <strong>{formatCurrency(item.price * item.quantity)}</strong>
        <button type="button" className="link-btn" onClick={onRemove}>Remove</button>
      </div>
    </li>
  );
}

export default CartLineItem;
