import { BRAND } from "../constants";

export type BuiltInPage = { title: string; description: string; html: string };

const wrap = (body: string) => body.trim();

export const BUILT_IN_PAGES: Record<string, BuiltInPage> = {
  about: {
    title: "About Us",
    description: "Learn about RYZORA, our story, our values and our promise to customers across Bangladesh.",
    html: wrap(`
      <p>RYZORA is a Bangladesh-based online store built on a simple idea: <strong>every choice should make life better</strong>. We serve customers from our base in Chattogram and ship to all 64 districts.</p>
      <h2>Our story</h2>
      <p>We started as a small local shop at Baro Quater, Mugoltoli Bazar Lane, Agrabad, Chattogram. Over the years we learned what customers really want: genuine products, clear prices and support that answers when you call. RYZORA brings that same shop experience online.</p>
      <h2>What we stand for</h2>
      <ul>
        <li><strong>Smart choice</strong> – we only list products we would use ourselves.</li>
        <li><strong>Honest price</strong> – the price you see is the price you pay. No hidden charges.</li>
        <li><strong>Real support</strong> – call or WhatsApp us on ${BRAND.phone} for any question.</li>
        <li><strong>Reliable delivery</strong> – Cash on Delivery is available so you can inspect before you pay.</li>
      </ul>
      <h2>Visit or contact us</h2>
      <p>${BRAND.address}<br/>Phone: ${BRAND.phone}<br/>Facebook: <a href="${BRAND.facebook}">facebook.com/ryzorabd</a></p>
    `),
  },
  contact: {
    title: "Contact Us",
    description: "Talk to RYZORA. Call, WhatsApp or send a message. We are here to help.",
    html: "",
  },
  faq: {
    title: "FAQ",
    description: "Frequently asked questions about ordering, delivery, payment, returns and tracking at RYZORA.",
    html: wrap(`
      <h2>How do I place an order?</h2>
      <p>Add products to your cart, go to checkout, fill in your delivery details and choose a payment method. You receive an order number right away.</p>
      <h2>What are the delivery charges?</h2>
      <ul>
        <li>Dhaka: ৳100</li>
        <li>Outside Dhaka: ৳130</li>
        <li>Free delivery on orders of ৳1,000 or more</li>
      </ul>
      <h2>Which payment methods do you accept?</h2>
      <p>Cash on Delivery, bKash, Nagad, Rocket and Upay. Card and internet banking payments are available when SSLCommerz is enabled. Only payment methods that are active appear at checkout.</p>
      <h2>How do I track my order?</h2>
      <p>Use the <a href="/track">Track Order</a> page. You need your order number and the phone number used at checkout.</p>
      <h2>Can I return a product?</h2>
      <p>Yes. Faulty or wrong items can be returned within 7 days of delivery. See our <a href="/return-refund-policy">Return and Refund Policy</a>.</p>
      <h2>Do I need an account to order?</h2>
      <p>No. Guest checkout works. An account lets you save addresses and see your order history in one place.</p>
    `),
  },
  "privacy-policy": {
    title: "Privacy Policy",
    description: "How RYZORA collects, uses and protects your personal information.",
    html: wrap(`
      <p>RYZORA respects your privacy. This policy explains what we collect and why.</p>
      <h2>Information we collect</h2>
      <ul>
        <li>Order details: name, phone number, email (if you provide it), delivery address and order notes.</li>
        <li>Account details: name, email and saved addresses when you create an account.</li>
        <li>Payment reference: the transaction ID you submit for mobile wallet payments. We do not store card numbers or wallet PINs.</li>
      </ul>
      <h2>How we use it</h2>
      <p>We use your information only to process orders, verify payments, deliver products, provide support and keep records required by law.</p>
      <h2>Who we share it with</h2>
      <p>We share delivery information with our courier partners. Payment providers receive the data needed to process your payment. We never sell your personal data.</p>
      <h2>Order tracking</h2>
      <p>To protect your privacy, the tracking page needs both your order number and phone number and never shows your full address, email or payment details.</p>
      <h2>Your choices</h2>
      <p>You can ask us to correct or delete your account details by calling ${BRAND.phone} or messaging us on WhatsApp.</p>
      <h2>Contact</h2>
      <p>${BRAND.name}, ${BRAND.address}. Phone: ${BRAND.phone}.</p>
    `),
  },
  "terms-and-conditions": {
    title: "Terms and Conditions",
    description: "The terms that apply when you shop with RYZORA.",
    html: wrap(`
      <p>By placing an order on this website you agree to these terms.</p>
      <h2>Products and prices</h2>
      <ul>
        <li>All prices are shown in Bangladeshi Taka (৳) and include applicable taxes unless stated otherwise.</li>
        <li>We try to show accurate stock and prices. If a product is unavailable or a price is clearly wrong, we will contact you before shipping.</li>
        <li>Promotional prices apply only while the offer is live or while stock lasts.</li>
      </ul>
      <h2>Orders</h2>
      <p>An order is confirmed after our team verifies it by phone, SMS, email or WhatsApp. We may cancel an order when stock runs out, the delivery address is outside our service area, or we suspect fraud.</p>
      <h2>Payment</h2>
      <p>Cash on Delivery is paid to the delivery person. For bKash, Nagad, Rocket and Upay we verify the transaction ID before shipping. Online card payments are processed by SSLCommerz.</p>
      <h2>Delivery</h2>
      <p>Delivery charges and free delivery thresholds are described in our <a href="/shipping-policy">Shipping Policy</a>.</p>
      <h2>Returns and refunds</h2>
      <p>See our <a href="/return-refund-policy">Return and Refund Policy</a>.</p>
      <h2>Contact</h2>
      <p>${BRAND.name}, ${BRAND.address}. Phone: ${BRAND.phone}.</p>
    `),
  },
  "return-refund-policy": {
    title: "Return and Refund Policy",
    description: "How returns, replacements and refunds work at RYZORA.",
    html: wrap(`
      <h2>7-day replacement</h2>
      <p>If a product arrives damaged, faulty or different from what you ordered, contact us within 7 days of delivery.</p>
      <h2>How to start a return</h2>
      <ul>
        <li>Call or WhatsApp ${BRAND.phone} with your order number.</li>
        <li>Keep the product, packaging and accessories ready.</li>
        <li>We will collect the item or ask you to send it back, depending on your area.</li>
      </ul>
      <h2>What we cover</h2>
      <ul>
        <li>Damaged or faulty on arrival: free replacement or full refund.</li>
        <li>Wrong item delivered: free replacement.</li>
      </ul>
      <h2>What we cannot accept</h2>
      <ul>
        <li>Items damaged by misuse, water, accident or unauthorised repair.</li>
        <li>Items returned without packaging or accessories.</li>
        <li>Requests made more than 7 days after delivery.</li>
      </ul>
      <h2>Refunds</h2>
      <p>Approved refunds are sent through the same payment method used for the order, usually within 5–7 working days after the item is received and checked.</p>
    `),
  },
  "shipping-policy": {
    title: "Shipping Policy",
    description: "Delivery charges, timelines and coverage for RYZORA orders in Bangladesh.",
    html: wrap(`
      <h2>Coverage</h2>
      <p>We deliver to all 64 districts of Bangladesh through our courier partners.</p>
      <h2>Delivery charges</h2>
      <table>
        <tr><th>Area</th><th>Charge</th></tr>
        <tr><td>Dhaka</td><td>৳100</td></tr>
        <tr><td>Outside Dhaka</td><td>৳130</td></tr>
        <tr><td>Orders of ৳1,000 or more</td><td>Free</td></tr>
      </table>
      <p>The free delivery threshold applies to the order amount after discount.</p>
      <h2>Delivery time</h2>
      <ul>
        <li>Inside Dhaka: usually 1–2 working days.</li>
        <li>Outside Dhaka: usually 2–5 working days.</li>
      </ul>
      <p>Remote areas and holidays may take longer.</p>
      <h2>Order confirmation</h2>
      <p>We call or message you to confirm every order before dispatch. Please keep your phone reachable.</p>
      <h2>Tracking</h2>
      <p>Once your order is shipped we add the courier name and tracking code. You can see it on the <a href="/track">Track Order</a> page.</p>
    `),
  },
};

export function renderParagraphs(text: string): string {
  // Admin-entered content is treated as trusted HTML. Escape nothing, but strip script tags.
  return text.replace(/<script[\s\S]*?<\/script>/gi, "");
}
