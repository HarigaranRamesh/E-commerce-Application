import { pool } from '../config/db.js';

// Static Store Policy & Service Knowledgebase for RAG
const STORE_POLICIES = {
  returns: 'We offer an easy 7-day hassle-free return and exchange policy from the date of delivery. Items must be unworn with original tags attached. Refunds are processed to the original payment method within 5-7 business days.',
  shipping: 'Standard delivery takes 3 to 5 business days across India. Express shipping arrives in 1 to 2 business days. Orders above ₹999 qualify for Free Standard Delivery.',
  payments: 'We accept Razorpay (UPI, Google Pay, PhonePe, Debit/Credit Cards, NetBanking), Stripe, and Cash on Delivery (COD) for eligible pin codes.',
  support: 'Customer support is available Monday to Saturday, 9:00 AM - 8:00 PM IST via email at support@clothingsstore.com.',
  sizes: 'We offer standard sizing: S (38"), M (40"), L (42"), XL (44"), and XXL (46"). Detailed size charts with chest, shoulder, and length measurements are available on every product page.',
  coupons: 'Active promotional coupon codes include: WELCOME10 (10% off on first order), SUPER20 (20% off on orders above ₹1000), and FREESHIP (Free shipping on orders above ₹499).'
};

// Styling & Fashion Knowledgebase
const FASHION_KNOWLEDGE = {
  formal: {
    title: 'Formal & Office Styling Tips',
    text: 'For office meetings or interviews, pair a crisp **Formal White Shirt** or **Oxford Blue Button-Down** with tailored slim trousers or chinos. Keep accessories minimal with black or brown leather shoes for a commanding, professional appearance.',
  },
  party: {
    title: 'Party & Celebration Styling Tips',
    text: 'For parties and evening celebrations, go bold! For women, our **Floral Print A-Line Midi Dress** or tiered sundresses make an unforgettable impression. For men, a fitted **Vintage Black Shirt** or smart layered blazer with dark washed jeans creates a sharp silhouette.',
  },
  summer: {
    title: 'Summer & Vacation Wardrobe',
    text: 'Stay cool and breezy in the heat with breathable 100% organic cotton and French flax linen. Our **Classic Linen Oversized Shirt** and lightweight cotton dresses offer effortless comfort under the sun.',
  },
  winter: {
    title: 'Winter & Layering Tips',
    text: 'For chilly weather, layering is key. Start with an essential crew neck tee, add an ultra-soft flannel button-down, and finish with our **Sherpa Fleece Pullover Hoodie** or winter thermal jackets.',
  },
  pairing: {
    title: 'Outfit Pairing Guide',
    text: 'Classic blue or black denim pairs seamlessly with crisp white shirts, neutral flannels, or graphic tees. For a smart-casual aesthetic, tuck a slim-fit shirt into beige chinos and finish with clean white sneakers.',
  },
  fabrics: {
    title: 'Fabric & Care Advice',
    text: 'We use premium combed cotton, French flax linen, and soft-washed denim. To preserve colors and fabric softness, machine wash in cold water with similar colors and hang dry away from direct scorching sunlight.',
  },
  brand: {
    title: 'About Clothings Store',
    text: 'Clothings Store is a modern luxury apparel destination providing ethically crafted, premium-tailored menswear, women\'s fashion, and kidswear. Every fabric is hand-selected for durability, skin comfort, and contemporary fit.',
  }
};

/**
 * Step 1: RETRIEVAL - Search the live PostgreSQL database for matching products
 */
export async function searchProductsRAG(userMessage, limit = 4) {
  try {
    const text = (userMessage || '').toLowerCase();

    // Extract potential price constraints (e.g., "under 1500" or "below 1000")
    const priceMatch = text.match(/(?:under|below|less than|within)\s*(?:₹|rs\.?|inr)?\s*(\d+)/i);
    const maxPrice = priceMatch ? parseFloat(priceMatch[1]) : null;

    // Detect gender intent
    let gender = null;
    if (/\b(women|womens|ladies|girls?|dress|frock|kurta|skirt)\b/i.test(text)) {
      if (/\b(girls?|kids?|boys?)\b/i.test(text)) gender = 'kids';
      else gender = 'women';
    } else if (/\b(kids?|boys?|girls?|children|child)\b/i.test(text)) {
      gender = 'kids';
    } else if (/\b(men|mens|gents|boys?|suit|blazer)\b/i.test(text)) {
      if (!/\b(women|womens)\b/i.test(text)) gender = 'men';
    }

    // Detect category keywords
    const categoryKeywords = ['shirts', 'pants', 'hoodies', 't-shirts', 'dresses', 'tops', 'ethnic', 'boys', 'girls'];
    let category = null;
    for (const cat of categoryKeywords) {
      if (text.includes(cat) || text.includes(cat.slice(0, -1))) {
        category = cat;
        break;
      }
    }

    // Clean search tokens (remove common conversational filler words)
    const stopWords = new Set(['show', 'me', 'find', 'looking', 'for', 'any', 'the', 'some', 'in', 'under', 'below', 'price', 'with', 'have', 'you', 'do', 'what', 'are', 'is', 'a', 'an', 'please', 'collection', 'styles', 'wear']);
    const tokens = text
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2 && !stopWords.has(w));

    const conditions = [];
    const values = [];

    if (gender) {
      values.push(gender);
      conditions.push(`LOWER(gender) = LOWER($${values.length})`);
    }

    if (category) {
      values.push(category);
      conditions.push(`(LOWER(category) = LOWER($${values.length}) OR LOWER(category) LIKE $${values.length} || '%')`);
    }

    if (maxPrice) {
      values.push(maxPrice);
      conditions.push(`price <= $${values.length}`);
    }

    if (tokens.length > 0) {
      const searchTerms = tokens.slice(0, 3);
      const tokenConditions = searchTerms.map((t) => {
        values.push(`%${t}%`);
        const idx = values.length;
        return `(name ILIKE $${idx} OR description ILIKE $${idx} OR category ILIKE $${idx} OR brand ILIKE $${idx})`;
      });
      conditions.push(`(${tokenConditions.join(' OR ')})`);
    }

    // Only fetch products in stock
    conditions.push('stock > 0');

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    values.push(limit);
    const limitPlaceholder = `$${values.length}`;

    const sql = `
      SELECT id, name, price, original_price, category, gender, image, rating, stock, brand, description
      FROM products
      ${whereClause}
      ORDER BY rating DESC, stock DESC
      LIMIT ${limitPlaceholder}
    `;

    const res = await pool.query(sql, values);
    return res.rows.map((r) => ({
      id: r.id,
      name: r.name,
      price: parseFloat(r.price),
      originalPrice: r.original_price ? parseFloat(r.original_price) : null,
      category: r.category,
      gender: r.gender,
      image: r.image,
      rating: parseFloat(r.rating || 0),
      stock: parseInt(r.stock, 10),
      brand: r.brand,
      description: r.description,
    }));
  } catch (err) {
    console.error('[RAG Product Search Error]:', err.message);
    return [];
  }
}

/**
 * Step 2: RETRIEVAL - Look up order status if user is asking about an order
 */
export async function lookupOrderRAG(userMessage, userId = null) {
  try {
    const text = userMessage || '';
    // Match UUIDs or alphanumeric order codes
    const orderMatch = text.match(/\b([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})\b/i);

    if (orderMatch) {
      const orderId = orderMatch[1];
      const res = await pool.query('SELECT * FROM orders WHERE id = $1 LIMIT 1', [orderId]);
      if (res.rows.length > 0) return res.rows[0];
    }

    // If user is authenticated and asks "my order" or "track order", fetch their most recent order
    if (userId && (/\b(my order|track order|where is my order|order status)\b/i.test(text))) {
      const res = await pool.query('SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1', [userId]);
      if (res.rows.length > 0) return res.rows[0];
    }

    return null;
  } catch (err) {
    console.error('[RAG Order Lookup Error]:', err.message);
    return null;
  }
}

/**
 * Step 3: AUGMENTATION & GENERATION - Build context and generate the response
 */
export async function generateChatResponse({ message, history = [], user = null }) {
  const lowerMsg = (message || '').toLowerCase().trim();

  // Guardrail 1: Profanity, Abusive Language, and Insults
  const isAbusive = /\b(fuck|f\*\*k|fck|fuk|shit|bitch|bastard|asshole|idiot|stupid|dumb|shut up|get lost|fuck off|f off|crap|dick|piss off|trash|garbage)\b/i.test(lowerMsg);
  if (isAbusive) {
    return {
      reply: "I'm here to assist you with a pleasant and helpful shopping experience. Let's keep our conversation respectful! 😊 How can I help you with our clothing collection, sizing, or orders?",
      products: [],
      suggestedQuestions: ["Show Trending Shirts", "Women's Dresses", "7-Day Return Policy"],
    };
  }

  // Guardrail 2: Gibberish or Keyboard Mash (e.g. "asdfghjk", "zzzzzzzz")
  const cleanTokens = lowerMsg.replace(/[^a-z0-9]/g, '');
  const isGibberish = (cleanTokens.length > 5 && !/[aeiouy]/i.test(cleanTokens)) || /(.)\1{4,}/.test(cleanTokens);
  if (isGibberish) {
    return {
      reply: "I didn't quite catch that! Could you please rephrase your question or tap one of the quick options below?",
      products: [],
      suggestedQuestions: ["Trending Shirts", "Women's Collection", "Shipping & Delivery"],
    };
  }

  // Guardrail 3: Out of Domain (Coding, Politics, Homework, Recipes)
  const isOutOfDomain = /\b(code|coding|python|javascript|react|programming|homework|math|calculate|prime minister|president|capital of|movie|song|actor|recipe|cook)\b/i.test(lowerMsg);
  if (isOutOfDomain) {
    return {
      reply: "I specialize specifically in fashion styling, outfit recommendations, order tracking, and store policies for **Clothings Store**. While I can't assist with general trivia or technical tasks, I'd love to help you find your next great outfit! 👔👗",
      products: [],
      suggestedQuestions: ["Show Men's Shirts", "Women's Dresses", "Kids' Collection"],
    };
  }

  const isShoppingQuery = /\b(show|find|buy|product|clothes|shirt|pant|hoodie|dress|top|price|wear|outfit|recommend|look|have|stock|under|below|collection|style|men|women|kid|girls?|boys?)\b/i.test(lowerMsg);
  const isPolicyQuery = /\b(return|exchange|refund|shipping|delivery|payment|upi|cod|size|chart|measurement|support|contact|phone|coupon|discount|promo|offer)\b/i.test(lowerMsg);

  // Styling & Fashion Knowledge matching
  let fashionAdvice = null;
  if (/\b(formal|interview|office|corporate|meeting|work)\b/i.test(lowerMsg)) {
    fashionAdvice = FASHION_KNOWLEDGE.formal;
  } else if (/\b(party|wedding|festival|celebrat|evening|reception|birthday|night)\b/i.test(lowerMsg)) {
    fashionAdvice = FASHION_KNOWLEDGE.party;
  } else if (/\b(summer|beach|hot|warm|vacation|holiday|sunny)\b/i.test(lowerMsg)) {
    fashionAdvice = FASHION_KNOWLEDGE.summer;
  } else if (/\b(winter|cold|chilly|fleece|snow|hoodie|warmth)\b/i.test(lowerMsg)) {
    fashionAdvice = FASHION_KNOWLEDGE.winter;
  } else if (/\b(pair|match|wear with|matches|combination|jeans|denim|chinos)\b/i.test(lowerMsg)) {
    fashionAdvice = FASHION_KNOWLEDGE.pairing;
  } else if (/\b(cotton|linen|fabric|material|wash|care|dry|iron)\b/i.test(lowerMsg)) {
    fashionAdvice = FASHION_KNOWLEDGE.fabrics;
  } else if (/\b(who are you|about you|about store|about brand|who made|what is this)\b/i.test(lowerMsg)) {
    fashionAdvice = FASHION_KNOWLEDGE.brand;
  }

  // Retrieve products only when the query is about shopping/products or general exploration
  const shouldSearchProducts = isShoppingQuery || Boolean(fashionAdvice) || !isPolicyQuery;

  let [matchedProducts, matchedOrder] = await Promise.all([
    shouldSearchProducts ? searchProductsRAG(message, 3) : Promise.resolve([]),
    lookupOrderRAG(message, user?.id || null),
  ]);

  // If fashion advice was matched but no products came from keyword search, get style-specific products
  if (fashionAdvice && matchedProducts.length === 0) {
    if (fashionAdvice === FASHION_KNOWLEDGE.formal) matchedProducts = await searchProductsRAG('formal shirt trousers', 3);
    else if (fashionAdvice === FASHION_KNOWLEDGE.party) matchedProducts = await searchProductsRAG('party dress blazer', 3);
    else if (fashionAdvice === FASHION_KNOWLEDGE.summer) matchedProducts = await searchProductsRAG('linen cotton dress', 3);
    else if (fashionAdvice === FASHION_KNOWLEDGE.winter) matchedProducts = await searchProductsRAG('hoodie fleece flannel', 3);
    else if (fashionAdvice === FASHION_KNOWLEDGE.pairing) matchedProducts = await searchProductsRAG('shirts t-shirts', 3);
  }

  // Check if store policies answer this query
  let relevantPolicy = null;
  if (/\b(coupon|discount|promo|promocode|offer|voucher|deal)\b/i.test(lowerMsg)) {
    relevantPolicy = STORE_POLICIES.coupons;
  } else if (/\b(return|exchange|refund)\b/i.test(lowerMsg)) {
    relevantPolicy = STORE_POLICIES.returns;
  } else if (/\b(shipping|delivery|deliver)\b/i.test(lowerMsg) || (/\b(track)\b/i.test(lowerMsg) && !matchedOrder)) {
    relevantPolicy = STORE_POLICIES.shipping;
  } else if (/\b(payment|upi|cod|cards?|netbanking|pay)\b/i.test(lowerMsg)) {
    relevantPolicy = STORE_POLICIES.payments;
  } else if (/\b(size|sizes|fit|fitting|measurement)\b/i.test(lowerMsg)) {
    relevantPolicy = STORE_POLICIES.sizes;
  } else if (/\b(support|contact|help|email|phone|customer care)\b/i.test(lowerMsg)) {
    relevantPolicy = STORE_POLICIES.support;
  }

  // Suggest dynamic follow-up questions
  const suggestedQuestions = [];
  if (matchedProducts.length > 0) {
    suggestedQuestions.push('Do you have discounts on these?');
    suggestedQuestions.push('What is the return policy?');
  } else if (relevantPolicy) {
    suggestedQuestions.push('Show Men\'s Collection');
    suggestedQuestions.push('Show Women\'s Dresses');
  } else if (fashionAdvice) {
    suggestedQuestions.push('Show Casual Styles');
    suggestedQuestions.push('Trending Shirts');
  } else {
    suggestedQuestions.push('Trending Shirts');
    suggestedQuestions.push('Women\'s Collection');
    suggestedQuestions.push('Check Delivery Times');
  }

  // Attempt to call Gemini API if key is present
  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) {
    try {
      const systemContext = `
You are "LuxeBot", the friendly, knowledgeable, and elegant AI shopping stylist and assistant for "Clothings Store".
Answer concisely, warmly, and helpfully using the provided live store context.

LIVE CONTEXT:
${matchedOrder ? `Customer Order Details: ID #${matchedOrder.id}, Status: ${matchedOrder.status}, Total: ₹${matchedOrder.total_price}, Tracking: ${matchedOrder.tracking_number || 'Processing in warehouse'}, Created: ${matchedOrder.created_at}` : ''}
${relevantPolicy ? `Store Policy: ${relevantPolicy}` : ''}
${fashionAdvice ? `Styling Advice Guide: ${fashionAdvice.text}` : ''}
${matchedProducts.length > 0 ? `Available Products in Database:\n${matchedProducts.map((p) => `- ${p.name} (₹${p.price}) in ${p.category} [Stock: ${p.stock}, Rating: ${p.rating}★]`).join('\n')}` : 'No exact product match in catalog.'}

GUIDELINES:
- You can answer ANY question the customer asks: styling advice, sizing, fashion matching, material care, order inquiries, and general friendly conversation.
- Format response with clean markdown bullets where helpful.
- If recommending products from the list, mention the exact price (₹).
- Keep responses friendly, elegant, and under 3-4 sentences.
      `.trim();

      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`;
      const payload = {
        contents: [
          { role: 'user', parts: [{ text: `${systemContext}\n\nCustomer Message: "${message}"` }] },
        ],
        generationConfig: {
          maxOutputTokens: 250,
          temperature: 0.3,
        },
      };

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        const data = await response.json();
        const replyText = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (replyText) {
          return {
            reply: replyText.trim(),
            products: matchedProducts,
            suggestedQuestions,
          };
        }
      }
    } catch (apiErr) {
      console.warn('[Gemini API Fallback Triggered]:', apiErr.message);
    }
  }

  // Smart Built-in E-Commerce Assistant (Zero-config instant response)
  let fallbackReply = '';

  const isGreeting = /\b(hello|hi|hey|good morning|good evening|good afternoon|namaste)\b/i.test(lowerMsg);
  const isThanks = /\b(thank you|thanks|thank u|thx|appreciate|great|awesome|helpful)\b/i.test(lowerMsg);
  const isBye = /\b(bye|goodbye|see you|cya|take care)\b/i.test(lowerMsg);

  if (matchedOrder) {
    const statusText = matchedOrder.status ? matchedOrder.status.toUpperCase() : 'PROCESSING';
    fallbackReply = `Here is the status of your order **#${matchedOrder.id.slice(0, 8)}**:\n\n` +
      `• **Status**: ${statusText}\n` +
      `• **Total**: ₹${matchedOrder.total_price}\n` +
      `• **Items**: ${Array.isArray(matchedOrder.order_items) ? matchedOrder.order_items.length : 1} items\n` +
      (matchedOrder.tracking_number ? `• **Tracking Number**: \`${matchedOrder.tracking_number}\`\n` : '• **Tracking**: Being prepared for dispatch\n') +
      `\nYou can also view full tracking details in your [My Orders](/my-orders) page!`;
  } else if (fashionAdvice) {
    fallbackReply = `✨ **${fashionAdvice.title}**\n\n${fashionAdvice.text}` +
      (matchedProducts.length > 0 ? `\n\nHere are handpicked items from our collection that match this style:` : '');
  } else if (relevantPolicy) {
    fallbackReply = `${relevantPolicy}\n\nWould you like me to recommend trending items from our collection?`;
  } else if (isGreeting) {
    fallbackReply = `Hello! 👋 Welcome to Clothings Store. I can help you discover outfits, track orders, find deals, and answer questions about sizing or returns. What are you looking for today?`;
  } else if (isThanks) {
    fallbackReply = `You're very welcome! 😊 Feel free to ask if you need anything else, or enjoy exploring our latest arrivals!`;
  } else if (isBye) {
    fallbackReply = `Goodbye! Have a fantastic day ahead. We look forward to seeing you again soon at Clothings Store! ✨`;
  } else if (matchedProducts.length > 0) {
    fallbackReply = `I found **${matchedProducts.length}** great ${matchedProducts.length === 1 ? 'option' : 'options'} tailored for you in our live catalog:\n\n` +
      matchedProducts.map((p) => `• **${p.name}** — ₹${p.price} (${p.rating}★)`).join('\n') +
      `\n\nClick any product card below to explore sizing and details!`;
  } else if (isShoppingQuery || /\b(collection|clothes|clothing|bestseller|popular|recommend|catalog|shop)\b/i.test(lowerMsg)) {
    const trending = await searchProductsRAG('shirts dresses', 3);
    fallbackReply = `Here are some of our current customer favorite bestsellers:\n\n` +
      trending.map((p) => `• **${p.name}** — ₹${p.price} (${p.rating}★)`).join('\n') +
      `\n\nClick any card below to explore sizes, or tell me what specific style you're looking for!`;
    matchedProducts = trending;
  } else {
    fallbackReply = `I'm your personal AI stylist and shopping assistant at **Clothings Store**! ✨\n\nI can help you discover outfits, explore our collections (Men's, Women's, Kids), track your orders, or check our store policies. How can I help you today?`;
    matchedProducts = [];
    suggestedQuestions.length = 0;
    suggestedQuestions.push("👕 Men's Shirts", "👗 Women's Dresses", "🚚 Shipping & Delivery", "🔄 7-Day Returns");
  }

  return {
    reply: fallbackReply,
    products: matchedProducts,
    suggestedQuestions,
  };
}
