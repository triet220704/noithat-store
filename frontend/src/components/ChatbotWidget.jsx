import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { getCategories, getProducts } from "../services/productsApi";
import { useCart } from "../contexts/CartContext";
import { getGeminiAdvice } from "../services/chatApi";

const QUICK_PROMPTS = [
  "Mình cần nội thất phòng khách",
  "Gợi ý sản phẩm dưới 5 triệu",
  "Cho mình mẫu bán chạy",
  "Bảo hành và đổi trả như thế nào?"
];

const GEMINI_COOLDOWN_MS = 20000;
const GEMINI_UNAVAILABLE_BACKOFF_MS = 10 * 60 * 1000;
const CHATBOT_WELCOME_KEY = "noithatstore_chatbot_welcomed";

const FAQ_RULES = [
  {
    pattern: /giao hang|ship|van chuyen|bao lau thi nhan|mấy ngay|may ngay/,
    answer:
      "MOCA hỗ trợ giao hàng toàn quốc. Nội thành thường 1-2 ngày, ngoại thành và liên tỉnh khoảng 3-7 ngày tùy khu vực."
  },
  {
    pattern: /bao hanh|doi tra|hoan tien|bao tri/,
    answer:
      "Sản phẩm được bảo hành theo dòng hàng, phổ biến 12-24 tháng. Nếu lỗi kỹ thuật từ nhà sản xuất, shop hỗ trợ đổi/trả theo chính sách hiện hành."
  },
  {
    pattern: /thanh toan|chuyen khoan|cod|tra gop|tra góp/,
    answer:
      "Bạn có thể thanh toán COD hoặc chuyển khoản. Với chuyển khoản, hệ thống hỗ trợ xác nhận giao dịch trước khi giao hàng."
  },
  {
    pattern: /dia chi|showroom|cua hang|lien he|hotline|so dien thoai|so dt/,
    answer:
      "Bạn có thể liên hệ hotline 0902 985 956 hoặc ghé showroom 127 Bình Lợi, Bình Thạnh, TP.HCM để được tư vấn trực tiếp."
  }
];

const HANDOFF_PATTERN = /gap nhan vien|tu van vien|goi toi|goi lai|khieu nai|khiếu nại|bao hanh gap|huy don|huỷ đơn/;

function normalizeText(value = "") {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function parseBudget(text) {
  const normalized = normalizeText(text);
  const match = normalized.match(/(\d+[\.,]?\d*)\s*(tr|trieu|m|k)?/);
  if (!match) {
    if (normalized.includes("re") || normalized.includes("gia mem")) {
      return { max: 3000000 };
    }
    if (normalized.includes("cao cap") || normalized.includes("sang")) {
      return { min: 8000000 };
    }
    return {};
  }

  const amount = Number(match[1].replace(",", "."));
  if (Number.isNaN(amount)) {
    return {};
  }

  let budget = amount;
  const unit = match[2] || "";
  if (unit === "k") {
    budget = amount * 1000;
  } else if (unit === "tr" || unit === "trieu" || unit === "m") {
    budget = amount * 1000000;
  } else if (amount < 1000) {
    budget = amount * 1000000;
  }

  const isMax = /duoi|toi da|khong qua|max/.test(normalized);
  const isMin = /tren|tu|it nhat|min/.test(normalized);

  if (isMax && !isMin) {
    return { max: budget };
  }
  if (isMin && !isMax) {
    return { min: budget };
  }
  return { max: budget };
}

function findNeedKeywords(userText) {
  const text = normalizeText(userText);
  const keywordMap = [
    {
      triggers: ["phong khach", "sofa", "tiep khach"],
      keywords: ["sofa", "ban tra", "ke tv", "phong khach", "ghe"],
      title: "phòng khách"
    },
    {
      triggers: ["phong ngu", "giuong", "tu quan ao", "tab dau giuong", "ban trang diem", "dem"],
      keywords: ["giuong", "phong ngu", "tab", "tu quan ao", "ban trang diem", "dem"],
      title: "phòng ngủ"
    },
    {
      triggers: ["lam viec", "ban lam viec", "van phong", "hoc tap"],
      keywords: ["ban", "ghe", "lam viec", "van phong", "ke sach"],
      title: "làm việc"
    },
    {
      triggers: ["phong an", "bep", "ban an"],
      keywords: ["ban an", "ghe an", "tu bep", "phong an"],
      title: "phòng ăn"
    }
  ];

  for (const item of keywordMap) {
    if (item.triggers.some((trigger) => text.includes(trigger))) {
      return item;
    }
  }

  return { keywords: [], title: "" };
}

function findStyleKeywords(userText) {
  const text = normalizeText(userText);
  const styleMap = [
    { trigger: ["toi gian", "minimal", "mininal", "simple"], value: "tối giản" },
    { trigger: ["hien dai", "modern"], value: "hiện đại" },
    { trigger: ["tan co dien", "co dien", "classic", "luxury"], value: "tân cổ điển" },
    { trigger: ["bac au", "scandinavian", "scandi"], value: "Bắc Âu" }
  ];

  const hit = styleMap.find((item) => item.trigger.some((keyword) => text.includes(keyword)));
  return hit?.value || "";
}

function findMaterialKeywords(userText) {
  const text = normalizeText(userText);
  if (/go tu nhien|go so*i|go oc cho|gỗ tự nhiên|gỗ sồi|gỗ óc chó/.test(text)) {
    return "gỗ tự nhiên";
  }
  if (/go cong nghiep|mdf|hdf|melamine|mfc/.test(text)) {
    return "gỗ công nghiệp";
  }
  if (/vai|ni|linen/.test(text)) {
    return "vải";
  }
  if (/da|simili|pu/.test(text)) {
    return "da";
  }
  return "";
}

function findColorKeywords(userText) {
  const text = normalizeText(userText);
  const colors = ["trang", "den", "xam", "ghi", "nau", "be", "xanh", "kem"];
  const hit = colors.find((color) => text.includes(` ${color}`) || text.startsWith(color));
  return hit || "";
}

function extractConversationIntent(userText) {
  const normalized = normalizeText(userText);
  const roomNeeds = findNeedKeywords(normalized);
  const budget = parseBudget(normalized);

  return {
    normalized,
    roomTitle: roomNeeds.title,
    roomKeywords: roomNeeds.keywords,
    budget,
    style: findStyleKeywords(normalized),
    material: findMaterialKeywords(normalized),
    color: findColorKeywords(normalized)
  };
}

function mergeIntentProfile(previous, nextIntent) {
  return {
    roomTitle: nextIntent.roomTitle || previous.roomTitle || "",
    roomKeywords: nextIntent.roomKeywords?.length ? nextIntent.roomKeywords : previous.roomKeywords || [],
    budgetMin: nextIntent.budget.min || previous.budgetMin || 0,
    budgetMax: nextIntent.budget.max || previous.budgetMax || 0,
    style: nextIntent.style || previous.style || "",
    material: nextIntent.material || previous.material || "",
    color: nextIntent.color || previous.color || ""
  };
}

function isGreetingIntent(text) {
  const compact = ` ${text.replace(/\s+/g, " ")} `;
  return /(\s|^)(xin chao|chao|hello|alo|hi)(\s|$)/.test(compact);
}

function isAmbiguousLifestyleMessage(text) {
  return /\b(muon ngu|buon ngu|met qua|chan qua|doi qua)\b/.test(text);
}

function hasShoppingSignal(text) {
  return /(mua|can|tim|goi y|tu van|chon|san pham|mau nao|sofa|giuong|tu quan ao|ban an|ban lam viec|ghe|ke tv|noi that|phong khach|phong ngu|phong an)/.test(text);
}

function dedupeProducts(items = []) {
  const seen = new Set();
  const unique = [];

  for (const product of items) {
    const key = product?.id
      ? `id:${product.id}`
      : `${normalizeText(product?.name || "")}|${Number(product?.price || 0)}|${product?.categoryId || 0}`;

    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    unique.push(product);
  }

  return unique;
}

function getServiceAutoReply(normalizedText) {
  const rule = FAQ_RULES.find((item) => item.pattern.test(normalizedText));
  if (rule) {
    return rule.answer;
  }

  return "";
}

export default function ChatbotWidget() {
  const { addItem } = useCart();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [input, setInput] = useState("");
  const [addedProductId, setAddedProductId] = useState(null);
  const [isReplying, setIsReplying] = useState(false);
  const [lastGeminiRequestAt, setLastGeminiRequestAt] = useState(0);
  const [geminiUnavailableUntil, setGeminiUnavailableUntil] = useState(0);
  const [intentProfile, setIntentProfile] = useState({
    roomTitle: "",
    roomKeywords: [],
    budgetMin: 0,
    budgetMax: 0,
    style: "",
    material: "",
    color: ""
  });
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: "bot",
      text: "Chào bạn. Mình là trợ lý tư vấn nội thất. Bạn cần mua cho phòng nào và ngân sách khoảng bao nhiêu?"
    }
  ]);
  const endRef = useRef(null);

  useEffect(() => {
    let ignore = false;

    async function loadData() {
      try {
        const [productData, categoryData] = await Promise.all([getProducts(), getCategories()]);
        if (!ignore) {
          setProducts(productData || []);
          setCategories(categoryData || []);
        }
      } catch (error) {
        if (!ignore) {
          setLoadError(error.message || "Không thể tải dữ liệu sản phẩm");
        }
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    }

    loadData();

    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    const welcomed = window.sessionStorage.getItem(CHATBOT_WELCOME_KEY);
    if (welcomed) {
      return;
    }

    const timer = window.setTimeout(() => {
      setIsOpen(true);
      setMessages((prev) => {
        if (prev.length > 0) {
          return prev;
        }

        return [
          {
            id: Date.now(),
            sender: "bot",
            text: "Chào bạn. Bạn đang có nhu cầu mua nội thất cho không gian nào để mình tư vấn nhanh cho bạn?"
          }
        ];
      });
      window.sessionStorage.setItem(CHATBOT_WELCOME_KEY, "1");
    }, 1000);

    return () => {
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (isOpen && endRef.current) {
      endRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  const categoryById = useMemo(() => {
    const map = new Map();
    categories.forEach((category) => {
      map.set(category.id, category.name);
    });
    return map;
  }, [categories]);

  const appendBotMessage = (payload) => {
    const recommendations = Array.isArray(payload?.recommendations)
      ? dedupeProducts(payload.recommendations)
      : undefined;

    setMessages((prev) => [
      ...prev,
      {
        id: Date.now() + Math.random(),
        sender: "bot",
        ...payload,
        ...(recommendations ? { recommendations } : {})
      }
    ]);
  };

  const getRecommendedProducts = (userText, activeProfile) => {
    const normalized = normalizeText(userText);
    const needs = {
      keywords: activeProfile.roomKeywords,
      title: activeProfile.roomTitle
    };
    const budget = {
      min: activeProfile.budgetMin,
      max: activeProfile.budgetMax
    };

    const matchingCategory = categories.find((category) =>
      normalized.includes(normalizeText(category.name))
    );

    let candidates = products.filter((product) => Number(product.stock) > 0);

    if (matchingCategory) {
      candidates = candidates.filter((product) => product.categoryId === matchingCategory.id);
    }

    if (needs.keywords.length) {
      candidates = candidates.filter((product) => {
        const haystack = normalizeText(`${product.name} ${product.description || ""}`);
        return needs.keywords.some((keyword) => haystack.includes(keyword));
      });
    }

    if (activeProfile.material) {
      candidates = candidates.filter((product) =>
        normalizeText(`${product.material || ""} ${product.description || ""}`).includes(
          normalizeText(activeProfile.material)
        )
      );
    }

    if (activeProfile.color) {
      candidates = candidates.filter((product) =>
        normalizeText(`${product.color || ""} ${product.description || ""} ${product.name || ""}`).includes(
          normalizeText(activeProfile.color)
        )
      );
    }

    if (activeProfile.style) {
      candidates = candidates.filter((product) =>
        normalizeText(`${product.description || ""} ${product.name || ""}`).includes(
          normalizeText(activeProfile.style)
        )
      );
    }

    if (budget.min) {
      candidates = candidates.filter((product) => Number(product.price) >= budget.min);
    }
    if (budget.max) {
      candidates = candidates.filter((product) => Number(product.price) <= budget.max);
    }

    if (!candidates.length) {
      candidates = products
        .filter((product) => Number(product.stock) > 0)
        .sort((a, b) => Number(b.stock) - Number(a.stock));
    }

    return {
      candidates: dedupeProducts(candidates)
        .sort((a, b) => {
          const scoreA = Number(a.stock || 0) + Number(a.reviewCount || 0) + Number(a.averageRating || 0) * 2;
          const scoreB = Number(b.stock || 0) + Number(b.reviewCount || 0) + Number(b.averageRating || 0) * 2;
          return scoreB - scoreA;
        })
        .slice(0, 3),
      needs,
      budget,
      matchingCategory
    };
  };

  const buildNeedClarification = (profile) => {
    if (!profile.roomTitle && !profile.budgetMax && !profile.budgetMin) {
      return "Mình cần thêm 2 thông tin để gợi ý chuẩn hơn: bạn mua cho phòng nào và ngân sách khoảng bao nhiêu?";
    }

    if (!profile.roomTitle) {
      return "Bạn đang ưu tiên mua cho khu vực nào: phòng khách, phòng ngủ, phòng ăn hay góc làm việc?";
    }

    if (!profile.budgetMax && !profile.budgetMin) {
      return "Bạn cho mình xin tầm ngân sách để lọc mẫu chính xác hơn, ví dụ dưới 8 triệu hoặc từ 10 triệu.";
    }

    if (!profile.material && !profile.color) {
      return "Bạn thích chất liệu hoặc màu nào không? Ví dụ gỗ tự nhiên, vải, da hoặc tone màu sáng.";
    }

    return "";
  };

  const buildFallbackReply = (normalized, candidates, needs, budget, matchingCategory) => {
    if (isGreetingIntent(normalized)) {
      return {
        text: "Chào bạn. Bạn cho mình biết bạn đang cần mua cho phòng nào và mức ngân sách để mình gợi ý chuẩn hơn nhé."
      };
    }

    if (/khuyen mai|ban chay|goi y nhanh|nen mua gi/.test(normalized)) {
      const topSelling = [...products]
        .filter((product) => Number(product.stock) > 0)
        .sort((a, b) => Number(b.stock) - Number(a.stock))
        .slice(0, 3);

      return {
        text: "Đây là 3 mẫu đang bán tốt và còn hàng trong tuần này:",
        recommendations: dedupeProducts(topSelling)
      };
    }

    const adviceParts = [];
    if (needs.title) {
      adviceParts.push(`nhu cầu ${needs.title}`);
    }
    if (matchingCategory) {
      adviceParts.push(`danh mục ${matchingCategory.name}`);
    }
    if (budget.max) {
      adviceParts.push(`mức giá dưới ${Number(budget.max).toLocaleString("vi-VN")} đ`);
    }
    if (budget.min) {
      adviceParts.push(`mức giá từ ${Number(budget.min).toLocaleString("vi-VN")} đ`);
    }

    return {
      text: adviceParts.length
        ? `Mình gợi ý theo ${adviceParts.join(", ")}. Bạn tham khảo 3 mẫu này nhé:`
        : "Mình gợi ý nhanh 3 sản phẩm phù hợp và đang còn hàng cho bạn:",
      recommendations: candidates
    };
  };

  const handleBotReply = async (userText) => {
    const parsedIntent = extractConversationIntent(userText);
    const normalized = parsedIntent.normalized;
    const mergedProfile = mergeIntentProfile(intentProfile, parsedIntent);
    setIntentProfile(mergedProfile);

    if (loadError) {
      appendBotMessage({
        text: "Mình chưa thể lấy dữ liệu sản phẩm lúc này. Bạn thử tải lại trang giúp mình nhé."
      });
      return;
    }

    if (isLoading) {
      appendBotMessage({
        text: "Mình đang cập nhật kho sản phẩm, bạn chờ mình một chút nhé."
      });
      return;
    }

    const serviceAutoReply = getServiceAutoReply(normalized);
    if (serviceAutoReply) {
      appendBotMessage({ text: serviceAutoReply });
      return;
    }

    if (isAmbiguousLifestyleMessage(normalized) && !hasShoppingSignal(normalized)) {
      appendBotMessage({
        text: "Bạn đang cần nghỉ ngơi rồi đó. Khi cần mua nội thất, bạn nói rõ giúp mình khu vực cần mua và ngân sách, ví dụ: giường phòng ngủ dưới 8 triệu."
      });
      return;
    }

    if (HANDOFF_PATTERN.test(normalized)) {
      appendBotMessage({
        text: "Mình đã ghi nhận yêu cầu hỗ trợ trực tiếp. Bạn có thể để lại số điện thoại hoặc gọi hotline 0902 985 956 để đội tư vấn xử lý nhanh cho bạn."
      });
      return;
    }

    const clarificationText = buildNeedClarification(mergedProfile);

    const { candidates, needs, budget, matchingCategory } = getRecommendedProducts(normalized, mergedProfile);
    const fallback = buildFallbackReply(normalized, candidates, needs, budget, matchingCategory);

    if (!hasShoppingSignal(normalized) && clarificationText) {
      appendBotMessage({ text: clarificationText });
      return;
    }

    if (clarificationText && !/goi y|tu van|chon|mua|nen mua|de cu|đề cử/.test(normalized)) {
      appendBotMessage({ text: clarificationText });
      return;
    }

    if (!candidates.length) {
      appendBotMessage({
        text: "Hiện mình chưa tìm được mẫu phù hợp ngay. Bạn thử nói rõ hơn phòng sử dụng, chất liệu hoặc ngân sách nhé."
      });
      return;
    }

    const now = Date.now();
    const isGeminiTemporarilyUnavailable = now < geminiUnavailableUntil;
    if (isGeminiTemporarilyUnavailable) {
      appendBotMessage({
        text: fallback.text,
        recommendations: fallback.recommendations || candidates
      });
      return;
    }

    const shouldThrottleGemini = now - lastGeminiRequestAt < GEMINI_COOLDOWN_MS;
    if (shouldThrottleGemini) {
      appendBotMessage({
        text: fallback.text,
        recommendations: fallback.recommendations || candidates
      });
      return;
    }

    try {
      setIsReplying(true);
      setLastGeminiRequestAt(now);
      const catalog = [...products]
        .filter((product) => Number(product.stock) > 0)
        .slice(0, 40)
        .map((product) => ({
          id: product.id,
          name: product.name,
          categoryName: categoryById.get(product.categoryId) || "Nội thất",
          price: Number(product.price) || 0,
          stock: Number(product.stock) || 0,
          material: product.material || "",
          color: product.color || "",
          description: product.description || ""
        }));

      const history = messages.slice(-6).map((message) => ({
        role: message.sender === "user" ? "user" : "assistant",
        text: message.text
      }));

      const geminiResponse = await getGeminiAdvice({
        message: `${userText}\nContext nhu cau hien tai: phong=${mergedProfile.roomTitle || "chua ro"}, ngan sach min=${mergedProfile.budgetMin || 0}, ngan sach max=${mergedProfile.budgetMax || 0}, chat lieu=${mergedProfile.material || "chua ro"}, mau=${mergedProfile.color || "chua ro"}, phong cach=${mergedProfile.style || "chua ro"}`,
        history,
        productCatalog: catalog
      });

      appendBotMessage({
        text: geminiResponse?.reply || fallback.text,
        recommendations: fallback.recommendations || candidates
      });
    } catch (error) {
      const message = (error?.message || "").toLowerCase();
      if (message.includes("gemini") || message.includes("quota") || message.includes("unavailable")) {
        setGeminiUnavailableUntil(Date.now() + GEMINI_UNAVAILABLE_BACKOFF_MS);
        appendBotMessage({
          text: fallback.text,
          recommendations: fallback.recommendations || candidates
        });
      } else {
        appendBotMessage(fallback);
      }
    } finally {
      setIsReplying(false);
    }
  };

  const handleSend = () => {
    if (isReplying) {
      return;
    }

    const trimmed = input.trim();
    if (!trimmed) {
      return;
    }

    setMessages((prev) => [
      ...prev,
      {
        id: Date.now(),
        sender: "user",
        text: trimmed
      }
    ]);
    setInput("");
    handleBotReply(trimmed);
  };

  const handleQuickPrompt = (prompt) => {
    if (isReplying) {
      return;
    }

    const trimmed = String(prompt || "").trim();
    if (!trimmed) {
      return;
    }

    setMessages((prev) => [
      ...prev,
      {
        id: Date.now(),
        sender: "user",
        text: trimmed
      }
    ]);
    setInput("");
    handleBotReply(trimmed);
  };

  const handleAddRecommendedProduct = (productId) => {
    addItem(productId, 1);
    setAddedProductId(productId);
    window.setTimeout(() => {
      setAddedProductId((prev) => (prev === productId ? null : prev));
    }, 1200);
  };

  return (
    <div className="chatbot-root" aria-live="polite">
      {isOpen && (
        <section className="chatbot-panel" aria-label="Tư vấn mua sắm">
          <header className="chatbot-header">
            <div>
              <strong>Trợ lý tư vấn</strong>
              <p>Gợi ý sản phẩm theo nhu cầu thực tế</p>
            </div>
            <button type="button" onClick={() => setIsOpen(false)} aria-label="Đóng chatbot">×</button>
          </header>

          <div className="chatbot-quick-actions">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => handleQuickPrompt(prompt)}
              >
                {prompt}
              </button>
            ))}
          </div>

          <div className="chatbot-messages">
            {messages.map((message) => (
              <article
                key={message.id}
                className={message.sender === "user" ? "chat-message user" : "chat-message bot"}
              >
                <p>{message.text}</p>
                {message.recommendations?.length > 0 && (
                  <div className="chat-recommend-list">
                    {message.recommendations.map((product) => (
                      <article key={product.id} className="chat-recommend-item">
                        <Link to={`/product/${product.id}`} className="chat-recommend-content">
                          <span className="chat-recommend-name">{product.name}</span>
                          <span>{categoryById.get(product.categoryId) || "Nội thất"}</span>
                          <strong>{Number(product.price).toLocaleString("vi-VN")} đ</strong>
                        </Link>
                        <button
                          type="button"
                          className={addedProductId === product.id ? "chat-add-btn is-added" : "chat-add-btn"}
                          onClick={() => handleAddRecommendedProduct(product.id)}
                        >
                          {addedProductId === product.id ? "Đã thêm" : "Thêm vào giỏ"}
                        </button>
                      </article>
                    ))}
                  </div>
                )}
              </article>
            ))}
            {isReplying && (
              <article className="chat-message bot chat-message-typing">
                <p>Trợ lý đang suy nghĩ...</p>
              </article>
            )}
            <div ref={endRef} />
          </div>

          <footer className="chatbot-input-wrap">
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  handleSend();
                }
              }}
              type="text"
              placeholder="Ví dụ: mình cần sofa dưới 8 triệu"
              disabled={isReplying}
            />
            <button type="button" onClick={handleSend} disabled={isReplying}>Gửi</button>
          </footer>
        </section>
      )}

      <button
        type="button"
        className="chatbot-toggle"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label="Mở chatbot tư vấn"
      >
        {isOpen ? "Đóng chat" : "Tư vấn AI"}
      </button>
    </div>
  );
}