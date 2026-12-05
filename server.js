import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;
const CACHE_MINUTES = Number(process.env.CACHE_MINUTES || 30);

const GNEWS_URL = "https://gnews.io/api/v4/search";

const ARTICLES_PER_PAGE = 10;
const PAGES_PER_REQUEST = 3;
const REQUEST_DELAY_MS = 1100;

// ======================================================
// CATEGORIES
// ======================================================

const CATEGORIES = {
  latest: "",
  politics: "politics OR government OR election OR minister",
  crime: "crime OR police OR arrest OR murder",
  education: "education OR school OR college OR university OR exam",
  business: "business OR economy OR company OR market",
  technology: "technology OR AI OR software OR startup",
  sports: "sports OR cricket OR football",
  health: "health OR hospital OR medical",
  entertainment: "entertainment OR cinema OR Bollywood",
  world: "world OR international OR global",
};

// ======================================================
// ALL INDIA STATES + UNION TERRITORIES
// ======================================================

const STATES = {
  "andhra-pradesh": {
    name: "Andhra Pradesh",
    keywords: ["Andhra Pradesh", "Visakhapatnam", "Vijayawada", "Tirupati"],
  },

  "arunachal-pradesh": {
    name: "Arunachal Pradesh",
    keywords: ["Arunachal Pradesh", "Itanagar"],
  },

  assam: {
    name: "Assam",
    keywords: ["Assam", "Guwahati"],
  },

  bihar: {
    name: "Bihar",
    keywords: ["Bihar", "Patna", "Gaya", "Muzaffarpur"],
  },

  chhattisgarh: {
    name: "Chhattisgarh",
    keywords: ["Chhattisgarh", "Raipur", "Bilaspur"],
  },

  goa: {
    name: "Goa",
    keywords: ["Goa", "Panaji", "Panjim"],
  },

  gujarat: {
    name: "Gujarat",
    keywords: ["Gujarat", "Ahmedabad", "Surat", "Vadodara", "Rajkot"],
  },

  haryana: {
    name: "Haryana",
    keywords: ["Haryana", "Gurugram", "Gurgaon", "Faridabad", "Panipat"],
  },

  "himachal-pradesh": {
    name: "Himachal Pradesh",
    keywords: ["Himachal Pradesh", "Shimla", "Manali", "Dharamshala"],
  },

  jharkhand: {
    name: "Jharkhand",
    keywords: ["Jharkhand", "Ranchi", "Jamshedpur", "Dhanbad"],
  },

  karnataka: {
    name: "Karnataka",
    keywords: ["Karnataka", "Bengaluru", "Bangalore", "Mysuru", "Mangalore"],
  },

  kerala: {
    name: "Kerala",
    keywords: ["Kerala", "Thiruvananthapuram", "Kochi", "Kozhikode"],
  },

  "madhya-pradesh": {
    name: "Madhya Pradesh",
    keywords: ["Madhya Pradesh", "Bhopal", "Indore", "Gwalior", "Jabalpur"],
  },

  maharashtra: {
    name: "Maharashtra",
    keywords: ["Maharashtra", "Mumbai", "Pune", "Nagpur", "Nashik"],
  },

  manipur: {
    name: "Manipur",
    keywords: ["Manipur", "Imphal"],
  },

  meghalaya: {
    name: "Meghalaya",
    keywords: ["Meghalaya", "Shillong"],
  },

  mizoram: {
    name: "Mizoram",
    keywords: ["Mizoram", "Aizawl"],
  },

  nagaland: {
    name: "Nagaland",
    keywords: ["Nagaland", "Kohima", "Dimapur"],
  },

  odisha: {
    name: "Odisha",
    keywords: ["Odisha", "Orissa", "Bhubaneswar", "Cuttack", "Rourkela"],
  },

  punjab: {
    name: "Punjab",
    keywords: ["Punjab", "Amritsar", "Ludhiana", "Jalandhar", "Patiala"],
  },

  rajasthan: {
    name: "Rajasthan",
    keywords: ["Rajasthan", "Jaipur", "Jodhpur", "Udaipur", "Kota"],
  },

  sikkim: {
    name: "Sikkim",
    keywords: ["Sikkim", "Gangtok"],
  },

  "tamil-nadu": {
    name: "Tamil Nadu",
    keywords: ["Tamil Nadu", "Chennai", "Coimbatore", "Madurai", "Salem"],
  },

  telangana: {
    name: "Telangana",
    keywords: ["Telangana", "Hyderabad", "Warangal", "Nizamabad"],
  },

  tripura: {
    name: "Tripura",
    keywords: ["Tripura", "Agartala"],
  },

  "uttar-pradesh": {
    name: "Uttar Pradesh",
    keywords: [
      "Uttar Pradesh",
      "Lucknow",
      "Kanpur",
      "Noida",
      "Ghaziabad",
      "Varanasi",
      "Prayagraj",
      "Agra",
      "Meerut",
    ],
  },

  uttarakhand: {
    name: "Uttarakhand",
    keywords: ["Uttarakhand", "Dehradun", "Haridwar", "Nainital"],
  },

  "west-bengal": {
    name: "West Bengal",
    keywords: ["West Bengal", "Kolkata", "Howrah", "Siliguri"],
  },

  // Union Territories

  "andaman-nicobar": {
    name: "Andaman & Nicobar",
    keywords: ["Andaman", "Nicobar", "Port Blair"],
  },

  chandigarh: {
    name: "Chandigarh",
    keywords: ["Chandigarh"],
  },

  "dadra-nagar-haveli-daman-diu": {
    name: "Dadra & Nagar Haveli and Daman & Diu",
    keywords: ["Daman", "Diu", "Silvassa"],
  },

  delhi: {
    name: "Delhi",
    keywords: ["Delhi", "New Delhi", "NCR"],
  },

  "jammu-kashmir": {
    name: "Jammu & Kashmir",
    keywords: ["Jammu Kashmir", "Jammu", "Kashmir", "Srinagar"],
  },

  ladakh: {
    name: "Ladakh",
    keywords: ["Ladakh", "Leh", "Kargil"],
  },

  lakshadweep: {
    name: "Lakshadweep",
    keywords: ["Lakshadweep", "Kavaratti"],
  },

  puducherry: {
    name: "Puducherry",
    keywords: ["Puducherry", "Pondicherry"],
  },
};

// ======================================================
// CACHE
// ======================================================

const cache = new Map();

function cacheKey(scope, value, category, page) {
  return `${scope}:${value}:${category}:${page}`;
}

function isCacheValid(entry) {
  if (!entry) return false;

  return (
    Date.now() - entry.timestamp <
    CACHE_MINUTES * 60 * 1000
  );
}

// ======================================================
// HELPERS
// ======================================================

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalize(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function buildCategoryQuery(category) {
  return CATEGORIES[category] || "";
}

function buildStateQuery(stateId) {
  const state = STATES[stateId];

  if (!state) return "";

  return state.keywords
    .map((keyword) =>
      keyword.includes(" ")
        ? `"${keyword}"`
        : keyword
    )
    .join(" OR ");
}

function buildStateCategoryQuery(stateId, category) {
  const stateQuery = buildStateQuery(stateId);
  const categoryQuery = buildCategoryQuery(category);

  if (!categoryQuery) {
    return `(${stateQuery})`;
  }

  return `(${stateQuery}) AND (${categoryQuery})`;
}

function normalizeArticle(article, state = null) {
  return {
    id:
      article.url ||
      `${article.publishedAt}-${article.title}`,

    title: article.title || "Untitled news",

    description: article.description || "",

    content: article.content || "",

    image: article.image || null,

    url: article.url || "#",

    publishedAt: article.publishedAt || null,

    source:
      article.source?.name ||
      "Unknown source",

    sourceUrl:
      article.source?.url ||
      "#",

    state: state
      ? STATES[state]?.name || state
      : null,
  };
}

// ======================================================
// GNEWS REQUEST
// ======================================================

async function fetchGNews(query, page = 1) {
  const url = new URL(GNEWS_URL);

  url.searchParams.set("q", query);
  url.searchParams.set("lang", "en");
  url.searchParams.set("country", "in");
  url.searchParams.set(
    "max",
    String(ARTICLES_PER_PAGE)
  );
  url.searchParams.set(
    "page",
    String(page)
  );
  url.searchParams.set(
    "sortby",
    "publishedAt"
  );
  url.searchParams.set(
    "nullable",
    "description,image"
  );

  const response = await fetch(
    url.toString(),
    {
      headers: {
        "X-Api-Key":
          process.env.GNEWS_API_KEY,
      },
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data?.errors
        ? JSON.stringify(data.errors)
        : data?.message ||
          `GNews error ${response.status}`
    );
  }

  return data;
}

// ======================================================
// FETCH MULTIPLE PAGES
// ======================================================

async function fetchNewsPages(
  query,
  state = null,
  pages = PAGES_PER_REQUEST
) {
  const articles = [];
  const seen = new Set();

  for (let page = 1; page <= pages; page++) {
    try {
      console.log(
        `GNews → page ${page} → ${query}`
      );

      const data = await fetchGNews(
        query,
        page
      );

      const pageArticles =
        data.articles || [];

      for (const article of pageArticles) {
        const normalized =
          normalizeArticle(
            article,
            state
          );

        if (
          !normalized.url ||
          normalized.url === "#"
        ) {
          continue;
        }

        if (seen.has(normalized.url)) {
          continue;
        }

        seen.add(normalized.url);

        articles.push(normalized);
      }

      if (
        pageArticles.length <
        ARTICLES_PER_PAGE
      ) {
        break;
      }

      if (page < pages) {
        await sleep(
          REQUEST_DELAY_MS
        );
      }
    } catch (error) {
      console.error(
        `GNews page ${page} failed:`,
        error.message
      );

      break;
    }
  }

  articles.sort(
    (a, b) =>
      new Date(b.publishedAt) -
      new Date(a.publishedAt)
  );

  return articles;
}

// ======================================================
// CACHED NEWS
// ======================================================

async function getCachedNews(
  scope,
  value,
  category,
  page,
  query,
  state = null
) {
  const key = cacheKey(
    scope,
    value,
    category,
    page
  );

  const existing = cache.get(key);

  if (isCacheValid(existing)) {
    console.log(
      `CACHE HIT → ${key}`
    );

    return existing.articles;
  }

  console.log(
    `CACHE MISS → ${key}`
  );

  const articles =
    await fetchNewsPages(
      query,
      state,
      page
    );

  cache.set(key, {
    timestamp: Date.now(),
    articles,
  });

  return articles;
}

// ======================================================
// HEALTH
// ======================================================

app.get(
  "/api/health",
  (req, res) => {
    res.json({
      success: true,
      brand: "ISTV",
      title: "India States TV",
      mode: "Full India News",
      states: Object.keys(STATES).length,
      categories:
        Object.keys(CATEGORIES),
      cacheMinutes:
        CACHE_MINUTES,
      articlesPerPage:
        ARTICLES_PER_PAGE,
      pagesPerRequest:
        PAGES_PER_REQUEST,
    });
  }
);

// ======================================================
// STATES
// ======================================================

app.get(
  "/api/states",
  (req, res) => {
    res.json({
      success: true,

      states: Object.entries(
        STATES
      ).map(([id, state]) => ({
        id,
        name: state.name,
      })),
    });
  }
);

// ======================================================
// CATEGORIES
// ======================================================

app.get(
  "/api/categories",
  (req, res) => {
    res.json({
      success: true,

      categories:
        Object.keys(
          CATEGORIES
        ),
    });
  }
);

// ======================================================
// NEWS
//
// Examples:
//
// /api/news?scope=india&category=latest
//
// /api/news?scope=india&category=politics
//
// /api/news?scope=state&state=delhi&category=latest
//
// /api/news?scope=state&state=maharashtra&category=crime
//
// /api/news?scope=category&category=sports
//
// ======================================================

app.get(
  "/api/news",
  async (req, res) => {
    const scope =
      String(
        req.query.scope ||
          "india"
      ).toLowerCase();

    const category =
      String(
        req.query.category ||
          "latest"
      ).toLowerCase();

    const state =
      String(
        req.query.state ||
          ""
      ).toLowerCase();

    const page = Math.max(
      1,
      Math.min(
        Number(req.query.page) || 1,
        10
      )
    );

    if (
      !Object.prototype.hasOwnProperty.call(
        CATEGORIES,
        category
      )
    ) {
      return res.status(400).json({
        success: false,
        error:
          "Invalid category",
      });
    }

    try {
      // ==================================================
      // INDIA
      // ==================================================

      if (scope === "india") {
        let query =
          buildCategoryQuery(
            category
          );

        if (!query) {
          query =
            "India OR Indian";
        } else {
          query = `(India OR Indian) AND (${query})`;
        }

        const articles =
          await getCachedNews(
            "india",
            "india",
            category,
            page,
            query
          );

        return res.json({
          success: true,
          scope: "india",
          category,
          page,
          total:
            articles.length,
          articles,
        });
      }

      // ==================================================
      // CATEGORY
      // ==================================================

      if (
        scope === "category"
      ) {
        let query =
          buildCategoryQuery(
            category
          );

        if (!query) {
          query =
            "India OR Indian";
        }

        const articles =
          await getCachedNews(
            "category",
            category,
            category,
            page,
            query
          );

        return res.json({
          success: true,
          scope: "category",
          category,
          page,
          total:
            articles.length,
          articles,
        });
      }

      // ==================================================
      // STATE
      // ==================================================

      if (scope === "state") {
        if (!STATES[state]) {
          return res.status(400).json({
            success: false,
            error:
              "Invalid state",
          });
        }

        const query =
          buildStateCategoryQuery(
            state,
            category
          );

        const articles =
          await getCachedNews(
            "state",
            state,
            category,
            page,
            query,
            state
          );

        return res.json({
          success: true,
          scope: "state",
          state,
          stateName:
            STATES[state].name,
          category,
          page,
          total:
            articles.length,
          articles,
        });
      }

      return res.status(400).json({
        success: false,
        error:
          "Invalid scope. Use india, category, or state.",
      });
    } catch (error) {
      console.error(
        "ISTV NEWS ERROR:",
        error
      );

      return res.status(500).json({
        success: false,
        error:
          error.message ||
          "Unable to fetch news",
      });
    }
  }
);

// ======================================================
// START SERVER
// ======================================================

app.listen(
  PORT,
  () => {
    console.log(
      "===================================="
    );

    console.log(
      `ISTV API running on port ${PORT}`
    );

    console.log(
      "Full India News Mode: ON"
    );

    console.log(
      `States/UTs: ${Object.keys(STATES).length}`
    );

    console.log(
      `Categories: ${Object.keys(CATEGORIES).length}`
    );

    console.log(
      `Pages per request: ${PAGES_PER_REQUEST}`
    );

    console.log(
      "===================================="
    );
  }
);