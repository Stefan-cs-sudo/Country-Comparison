import { useReducer } from 'react';

export type Product = {
  id: number;
  name: string;
  price: number;
};

export type CartItem = Product & {
  quantity: number;
};

export type CartState = {
  items: CartItem[];
  discount: number;
  shipping: number;
  lastAction: string;
};

export type CartAction =
  | { type: 'ADD_ITEM'; payload: Product }
  | { type: 'REMOVE_ITEM'; payload: number }
  | { type: 'UPDATE_QUANTITY'; payload: { id: number; quantity: number } }
  | { type: 'APPLY_DISCOUNT'; payload: number }
  | { type: 'CLEAR_CART' }
  | { type: 'SET_SHIPPING'; payload: number };

// Complex reducer for shopping cart management
export const cartReducer = (state: CartState, action: CartAction): CartState => {
  switch (action.type) {
    case 'ADD_ITEM': {
      const existingItem = state.items.find(item => item.id === action.payload.id);

      if (existingItem) {
        return {
          ...state,
          items: state.items.map(item =>
            item.id === action.payload.id
              ? { ...item, quantity: item.quantity + 1 }
              : item
          ),
          lastAction: `Added ${action.payload.name} (quantity updated)`,
        };
      }

      return {
        ...state,
        items: [...state.items, { ...action.payload, quantity: 1 }],
        lastAction: `Added ${action.payload.name} to cart`,
      };
    }

    case 'REMOVE_ITEM': {
      const item = state.items.find(item => item.id === action.payload);
      return {
        ...state,
        items: state.items.filter(item => item.id !== action.payload),
        lastAction: `Removed ${item ? item.name : 'item'} from cart`,
      };
    }

    case 'UPDATE_QUANTITY': {
      const { id, quantity } = action.payload;
      const item = state.items.find(item => item.id === id);

      if (quantity <= 0) {
        return {
          ...state,
          items: state.items.filter(item => item.id !== id),
          lastAction: `Removed ${item ? item.name : 'item'} from cart`,
        };
      }

      return {
        ...state,
        items: state.items.map(item =>
          item.id === id ? { ...item, quantity } : item
        ),
        lastAction: `Updated ${item ? item.name : 'item'} quantity to ${quantity}`,
      };
    }

    case 'APPLY_DISCOUNT':
      return {
        ...state,
        discount: action.payload,
        lastAction: `Applied ${action.payload}% discount`,
      };

    case 'CLEAR_CART':
      return {
        ...state,
        items: [],
        discount: 0,
        lastAction: 'Cleared cart',
      };

    case 'SET_SHIPPING':
      return {
        ...state,
        shipping: action.payload,
        lastAction: `Set shipping to ${action.payload}`,
      };

    default: {
      const _exhaustiveCheck: never = action;
      throw new Error(`Unknown action type: ${JSON.stringify(_exhaustiveCheck)}`);
    }
  }
};

const PRODUCTS: Product[] = [
  { id: 1, name: 'Laptop', price: 999 },
  { id: 2, name: 'Mouse', price: 25 },
  { id: 3, name: 'Keyboard', price: 75 },
  { id: 4, name: 'Monitor', price: 299 },
];

export default function ShoppingCart() {
  const [state, dispatch] = useReducer(cartReducer, {
    items: [],
    discount: 0,
    shipping: 0,
    lastAction: 'Cart initialized',
  });

  // React Compiler optimizează automat aceste calcule derivate
  const subtotal = state.items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const savings = subtotal * (state.discount / 100);
  const total = Math.max(0, subtotal - savings + state.shipping);
  const itemCount = state.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div>
      <h4>Shopping Cart ({itemCount} items)</h4>

      <p style={{ fontStyle: 'italic', color: '#666' }}>
        Last action: {state.lastAction}
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
        <div>
          <h5>Products</h5>
          {PRODUCTS.map(product => (
            <div
              key={product.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0.5rem',
                border: '1px solid #ddd',
                marginBottom: '0.5rem',
              }}
            >
              <span>
                {product.name} - ${product.price}
              </span>
              <button
                onClick={() => dispatch({ type: 'ADD_ITEM', payload: product })}
              >
                Add to Cart
              </button>
            </div>
          ))}
        </div>

        <div>
          <h5>Cart Items</h5>
          {state.items.length === 0 ? (
            <p>Your cart is empty</p>
          ) : (
            state.items.map(item => (
              <div
                key={item.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '0.5rem',
                  border: '1px solid #ddd',
                  marginBottom: '0.5rem',
                }}
              >
                <div>
                  <div>
                    {item.name} - ${item.price}
                  </div>
                  <small>
                    Qty: {item.quantity} | Total: $
                    {(item.price * item.quantity).toFixed(2)}
                  </small>
                </div>

                <div>
                  <button
                    onClick={() =>
                      dispatch({
                        type: 'UPDATE_QUANTITY',
                        payload: { id: item.id, quantity: item.quantity - 1 },
                      })
                    }
                  >
                    -
                  </button>

                  <button
                    onClick={() =>
                      dispatch({
                        type: 'UPDATE_QUANTITY',
                        payload: { id: item.id, quantity: item.quantity + 1 },
                      })
                    }
                  >
                    +
                  </button>

                  <button
                    onClick={() =>
                      dispatch({ type: 'REMOVE_ITEM', payload: item.id })
                    }
                  >
                    ×
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {itemCount > 0 && (
        <div
          style={{
            marginTop: '2rem',
            padding: '1rem',
            border: '2px solid #333',
            borderRadius: '8px',
          }}
        >
          <h5>Cart Summary</h5>

          <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
            <button
              onClick={() => dispatch({ type: 'APPLY_DISCOUNT', payload: 10 })}
            >
              10% Off
            </button>
            <button
              onClick={() => dispatch({ type: 'APPLY_DISCOUNT', payload: 20 })}
            >
              20% Off
            </button>
            <button
              onClick={() => dispatch({ type: 'SET_SHIPPING', payload: 9.99 })}
            >
              Add Shipping ($9.99)
            </button>
            <button
              onClick={() => dispatch({ type: 'SET_SHIPPING', payload: 0 })}
            >
              Free Shipping
            </button>
          </div>

          <div>
            <p>Subtotal: ${subtotal.toFixed(2)}</p>
            {state.discount > 0 && (
              <p style={{ color: '#333' }}>
                Discount ({state.discount}%): -${savings.toFixed(2)}
              </p>
            )}
            {state.shipping > 0 && <p>Shipping: ${state.shipping.toFixed(2)}</p>}
            <p style={{ fontSize: '1.2em', fontWeight: 'bold' }}>
              Total: ${total.toFixed(2)}
            </p>

            <button
              onClick={() => dispatch({ type: 'CLEAR_CART' })}
              style={{
                marginTop: '1rem',
                backgroundColor: '#111',
                color: 'white',
              }}
            >
              Clear Cart
            </button>
          </div>
        </div>
      )}
    </div>
  );
}