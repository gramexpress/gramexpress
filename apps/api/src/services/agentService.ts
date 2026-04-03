import { createAgentLog, listProducts, listShops } from './dataStore.js';
import { estimateEtaMinutes, haversineDistanceKm } from '../utils/distance.js';
import type { Coordinates, ProductRecord } from '../types/domain.js';

const itemAliases = [
  {
    productId: 'prod-milk',
    name: 'Nandini Milk',
    category: 'grocery',
    aliases: ['milk', 'hallu', 'ಹಾಲು'],
    unit: 'litre',
  },
  {
    productId: 'prod-dolo',
    name: 'Dolo 650',
    category: 'medical',
    aliases: ['dolo', 'tablet', 'fever tablet'],
    unit: 'strip',
  },
  {
    productId: 'prod-sona-rice',
    name: 'Fresh Sona Masoori',
    category: 'grocery',
    aliases: ['rice', 'akki', 'ಅಕ್ಕಿ'],
    unit: 'bag',
  },
  {
    productId: 'prod-eggs',
    name: 'Organic Desi Eggs',
    category: 'grocery',
    aliases: ['eggs', 'motte', 'ಮೊಟ್ಟೆ'],
    unit: 'tray',
  },
  {
    productId: 'prod-bun',
    name: 'Butter Bun Pack',
    category: 'bakery',
    aliases: ['bread', 'bun', 'buns'],
    unit: 'pack',
  },
];

function detectLanguage(text: string) {
  return /[\u0C80-\u0CFF]/.test(text) ? 'kn' : 'en';
}

function parseQuantity(text: string, alias: string) {
  const pattern = new RegExp(`(\\d+)\\s*(?:x\\s*)?${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i');
  const match = text.match(pattern);
  return match ? Number(match[1]) : 1;
}

export async function parseIntent(text: string) {
  const normalized = text.trim().toLowerCase();
  const detectedLanguage = detectLanguage(text);
  const items = itemAliases.flatMap((candidate) => {
    const alias = candidate.aliases.find((value) => normalized.includes(value.toLowerCase()));

    if (!alias) {
      return [];
    }

    return [
      {
        productId: candidate.productId,
        name: candidate.name,
        qty: parseQuantity(normalized, alias.toLowerCase()),
        unit: candidate.unit,
        category: candidate.category,
      },
    ];
  });

  const urgency = normalized.includes('urgent') || normalized.includes('ತುರ್ತು') ? 'urgent' : 'normal';
  const needsClarification = items.length === 0;
  const confidence = needsClarification ? 0.62 : 0.9;
  const clarificationQuestion =
    detectedLanguage === 'kn'
      ? 'ಯಾವ ವಸ್ತು ಬೇಕು ಎಂದು ಒಂದೇ ಸಲ ಇನ್ನಷ್ಟು ಸ್ಪಷ್ಟವಾಗಿ ಹೇಳುತ್ತೀರಾ?'
      : 'Please tell me which item you want in one short line.';

  const output = {
    items,
    urgency,
    detected_language: detectedLanguage,
    needs_clarification: needsClarification,
    clarification_question: needsClarification ? clarificationQuestion : null,
    confidence,
  };

  await createAgentLog({
    agent: 'intent-parser',
    action: 'intent_parsed',
    confidence,
    escalated: needsClarification,
    input: { text },
    output,
  });

  return output;
}

type RouteRequest = {
  customerLocation: Coordinates;
  items: Array<{ productId?: string; name?: string; qty: number }>;
};

function buildMatchedProductMap(products: ProductRecord[]) {
  return new Map(products.map((product) => [product._id, product]));
}

export async function routeShop({ customerLocation, items }: RouteRequest) {
  const [shops, products] = await Promise.all([listShops(), listProducts()]);
  const productMap = buildMatchedProductMap(products);

  const candidates = shops
    .filter((shop) => shop.isOpen && shop.approvalStatus === 'approved')
    .map((shop) => {
      const shopProducts = products.filter((product) => product.shopId === shop._id);
      const matches = items.filter((item) => {
        if (item.productId) {
          const product = productMap.get(item.productId);
          return shopProducts.some(
            (shopProduct) => shopProduct._id === item.productId && shopProduct.stock >= item.qty,
          ) && !!product;
        }

        return shopProducts.some(
          (shopProduct) =>
            shopProduct.name.toLowerCase() === item.name?.toLowerCase() &&
            shopProduct.stock >= item.qty,
        );
      }).length;
      const distanceKm = haversineDistanceKm(customerLocation, shop.location);
      const score = matches * 10 + shop.rating * 2 - distanceKm;

      return {
        shop,
        matches,
        distanceKm,
        etaMinutes: estimateEtaMinutes(distanceKm),
        score,
      };
    })
    .sort((left, right) => right.score - left.score);

  const selected = candidates[0];
  const fallbackOptions = candidates.slice(1, 3).map((candidate) => ({
    shopId: candidate.shop._id,
    shopName: candidate.shop.name,
    etaMinutes: candidate.etaMinutes,
    distanceKm: Number(candidate.distanceKm.toFixed(2)),
  }));

  const confidence = selected ? Math.min(0.98, 0.7 + selected.matches * 0.08) : 0.4;
  const output = {
    candidatesConsidered: candidates.length,
    selectedShopId: selected?.shop._id ?? null,
    confidence,
    selectedShopReason: selected
      ? 'Nearest open shop with strongest stock coverage and best rating balance.'
      : 'No shop available with enough matching stock.',
    etaMinutes: selected?.etaMinutes ?? null,
    fallbackOptions,
  };

  await createAgentLog({
    agent: 'smart-routing',
    action: 'shop_routed',
    confidence,
    escalated: confidence < 0.8,
    input: { customerLocation, items },
    output,
  });

  return output;
}

export async function generateSupportReply(
  message: string,
  context?: { orderId?: string; status?: string },
) {
  const normalized = message.toLowerCase();

  let response = 'Your request is with our support team. We will update you shortly.';
  let escalated = false;
  let confidence = 0.78;

  if (normalized.includes('refund') || normalized.includes('cancel')) {
    response =
      'I can help with that. Your case is marked for refund review, and a support executive will confirm the next step.';
    escalated = true;
    confidence = 0.81;
  } else if (
    normalized.includes('where') ||
    normalized.includes('late') ||
    normalized.includes('delay')
  ) {
    response = `Your order ${context?.orderId ?? ''} is currently ${
      context?.status ?? 'being processed'
    }. The rider is on the way and the ETA is still within the active delivery window.`;
    confidence = 0.9;
  } else if (normalized.includes('legal') || normalized.includes('complaint')) {
    response =
      'I have marked this as a formal complaint and escalated it to our human support desk for priority handling.';
    escalated = true;
    confidence = 0.86;
  }

  const output = { response, escalated, confidence };

  await createAgentLog({
    agent: 'support-agent',
    action: 'support_reply_generated',
    confidence,
    escalated,
    input: { message, context },
    output,
  });

  return output;
}
