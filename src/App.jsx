import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

const STATES = [
  { id: "andhra-pradesh", name: "Andhra Pradesh" },
  { id: "arunachal-pradesh", name: "Arunachal Pradesh" },
  { id: "assam", name: "Assam" },
  { id: "bihar", name: "Bihar" },
  { id: "chhattisgarh", name: "Chhattisgarh" },
  { id: "goa", name: "Goa" },
  { id: "gujarat", name: "Gujarat" },
  { id: "haryana", name: "Haryana" },
  { id: "himachal-pradesh", name: "Himachal Pradesh" },
  { id: "jharkhand", name: "Jharkhand" },
  { id: "karnataka", name: "Karnataka" },
  { id: "kerala", name: "Kerala" },
  { id: "madhya-pradesh", name: "Madhya Pradesh" },
  { id: "maharashtra", name: "Maharashtra" },
  { id: "manipur", name: "Manipur" },
  { id: "meghalaya", name: "Meghalaya" },
  { id: "mizoram", name: "Mizoram" },
  { id: "nagaland", name: "Nagaland" },
  { id: "odisha", name: "Odisha" },
  { id: "punjab", name: "Punjab" },
  { id: "rajasthan", name: "Rajasthan" },
  { id: "sikkim", name: "Sikkim" },
  { id: "tamil-nadu", name: "Tamil Nadu" },
  { id: "telangana", name: "Telangana" },
  { id: "tripura", name: "Tripura" },
  { id: "uttar-pradesh", name: "Uttar Pradesh" },
  { id: "uttarakhand", name: "Uttarakhand" },
  { id: "west-bengal", name: "West Bengal" },
  { id: "andaman-nicobar", name: "Andaman & Nicobar" },
  { id: "chandigarh", name: "Chandigarh" },
  {
    id: "dadra-nagar-haveli-daman-diu",
    name: "Dadra & Nagar Haveli and Daman & Diu",
  },
  { id: "delhi", name: "Delhi" },
  { id: "jammu-kashmir", name: "Jammu & Kashmir" },
  { id: "ladakh", name: "Ladakh" },
  { id: "lakshadweep", name: "Lakshadweep" },
  { id: "puducherry", name: "Puducherry" },
];

const CATEGORIES = [
  { id: "latest", label: "Latest" },
  { id: "politics", label: "Politics" },
  { id: "crime", label: "Crime" },
  { id: "education", label: "Education" },
  { id: "business", label: "Business" },
  { id: "technology", label: "Technology" },
  { id: "sports", label: "Sports" },
  { id: "health", label: "Health" },
  { id: "entertainment", label: "Entertainment" },
  { id: "world", label: "World" },
];

function formatTime(dateString) {
  if (!dateString) return "";

  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function App() {
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const [category, setCategory] = useState("latest");
  const [selectedState, setSelectedState] = useState("");
  const [search, setSearch] = useState("");

  const [mobileMenu, setMobileMenu] = useState(false);
  const [statesOpen, setStatesOpen] = useState(false);

  const [activeStory, setActiveStory] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const [touchStart, setTouchStart] = useState(null);

  const articleScrollRef = useRef(null);

  const selectedStateName = useMemo(() => {
    return (
      STATES.find((state) => state.id === selectedState)?.name || ""
    );
  }, [selectedState]);

  const buildParams = useCallback(
    (targetPage) => {
      const params = new URLSearchParams();

      if (selectedState) {
        params.set("scope", "state");
        params.set("state", selectedState);
      } else if (category !== "latest") {
        params.set("scope", "category");
      } else {
        params.set("scope", "india");
      }

      params.set("category", category);
      params.set("page", String(targetPage));

      return params;
    },
    [category, selectedState]
  );

  const loadNews = useCallback(async () => {
    setLoading(true);
    setError("");
    setActiveStory(0);
    setPage(1);
    setHasMore(true);

    try {
      const params = buildParams(1);

      const response = await fetch(`/api/news?${params.toString()}`);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || "Unable to load ISTV news"
        );
      }

      setNews(data.articles || []);
      setHasMore(data.hasMore ?? false);
    } catch (err) {
      console.error("ISTV NEWS ERROR:", err);

      setError(
        err.message || "Unable to load news."
      );

      setNews([]);
    } finally {
      setLoading(false);
    }
  }, [buildParams]);

  const loadMoreNews = useCallback(async () => {
    if (loading || loadingMore || !hasMore) return;

    setLoadingMore(true);

    const nextPage = page + 1;

    try {
      const params = buildParams(nextPage);

      const response = await fetch(
        `/api/news?${params.toString()}`
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || "Unable to load more news"
        );
      }

      const newArticles = data.articles || [];

      setNews((current) => {
        const existingUrls = new Set(
          current.map((article) => article.url)
        );

        const uniqueArticles = newArticles.filter(
          (article) =>
            article.url &&
            !existingUrls.has(article.url)
        );

        return [...current, ...uniqueArticles];
      });

      setPage(nextPage);
      setHasMore(data.hasMore ?? false);
    } catch (err) {
      console.error(
        "ISTV LOAD MORE ERROR:",
        err
      );
    } finally {
      setLoadingMore(false);
    }
  }, [
    page,
    hasMore,
    loading,
    loadingMore,
    buildParams,
  ]);

  useEffect(() => {
    loadNews();
  }, [loadNews]);

  const filteredArticles = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return news;

    return news.filter((article) =>
      [
        article.title,
        article.description,
        article.content,
        article.source,
        article.state,
      ]
        .filter(Boolean)
        .some((value) =>
          String(value)
            .toLowerCase()
            .includes(query)
        )
    );
  }, [news, search]);

  const activeArticle =
    filteredArticles[activeStory];

  /* Reset article body scroll whenever story changes */
  useEffect(() => {
    if (articleScrollRef.current) {
      articleScrollRef.current.scrollTop = 0;
    }
  }, [activeArticle?.id]);

  /* Automatically fetch more stories */
  useEffect(() => {
    if (
      !filteredArticles.length ||
      loadingMore ||
      !hasMore
    ) {
      return;
    }

    const remaining =
      filteredArticles.length -
      activeStory -
      1;

    if (remaining <= 3) {
      loadMoreNews();
    }
  }, [
    activeStory,
    filteredArticles.length,
    loadingMore,
    hasMore,
    loadMoreNews,
  ]);

  function changeStory(direction) {
    if (!filteredArticles.length) return;

    setActiveStory((current) => {
      const next = current + direction;

      if (next < 0) {
        return filteredArticles.length - 1;
      }

      if (next >= filteredArticles.length) {
        if (hasMore) {
          loadMoreNews();
          return current;
        }

        return 0;
      }

      return next;
    });
  }

  function handleTouchStart(event) {
    setTouchStart(
      event.touches[0].clientY
    );
  }

  function handleTouchEnd(event) {
    if (touchStart === null) return;

    const end =
      event.changedTouches[0].clientY;

    const distance =
      touchStart - end;

    if (Math.abs(distance) > 60) {
      changeStory(
        distance > 0 ? 1 : -1
      );
    }

    setTouchStart(null);
  }

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if (event.key === "ArrowDown") {
        changeStory(1);
      }

      if (event.key === "ArrowUp") {
        changeStory(-1);
      }
    };

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [filteredArticles.length, hasMore]);

  function selectIndia() {
    setSelectedState("");
    setCategory("latest");
    setSearch("");
    setActiveStory(0);
    setStatesOpen(false);
    setMobileMenu(false);
  }

  function selectCategory(categoryId) {
    setCategory(categoryId);
    setSelectedState("");
    setSearch("");
    setActiveStory(0);
    setStatesOpen(false);
    setMobileMenu(false);
  }

  function selectState(stateId) {
    setSelectedState(stateId);
    setCategory("latest");
    setSearch("");
    setActiveStory(0);
    setStatesOpen(false);
    setMobileMenu(false);
  }

  return (
    <div className="app-shell">
      {/* ================= TOP BAR ================= */}

      <header className="topbar">
        <div className="container topbar-inner">

          <button
            className="brand"
            onClick={selectIndia}
          >
            <span className="brand-mark">
              IS
            </span>

            <span>
              <strong>ISTV</strong>
              <small>
                India States TV
              </small>
            </span>
          </button>

          <nav
            className={
              mobileMenu
                ? "main-nav open"
                : "main-nav"
            }
          >
            <button
              className="nav-link"
              onClick={selectIndia}
            >
              Home
            </button>

            <button
              className={
                !selectedState
                  ? "nav-link active"
                  : "nav-link"
              }
              onClick={() => {
                setSelectedState("");
                setSearch("");
                setActiveStory(0);
                setMobileMenu(false);
              }}
            >
              India
            </button>

            <button
              className="nav-link"
              onClick={() =>
                selectCategory("politics")
              }
            >
              Politics
            </button>

            <button
              className="nav-link"
              onClick={() =>
                selectCategory("business")
              }
            >
              Business
            </button>

            <button
              className="nav-link"
              onClick={() =>
                selectCategory("technology")
              }
            >
              Technology
            </button>

            <div className="states-menu-wrapper">
              <button
                className="nav-link states-toggle"
                onClick={() =>
                  setStatesOpen(
                    (value) => !value
                  )
                }
              >
                {selectedStateName ||
                  "States"}{" "}
                ▾
              </button>

              {statesOpen && (
                <div className="states-menu">
                  <button
                    className="state-menu-item all-state"
                    onClick={selectIndia}
                  >
                    🇮🇳 All India
                  </button>

                  <div className="states-menu-divider" />

                  {STATES.map((state) => (
                    <button
                      key={state.id}
                      className={
                        selectedState ===
                        state.id
                          ? "state-menu-item selected"
                          : "state-menu-item"
                      }
                      onClick={() =>
                        selectState(
                          state.id
                        )
                      }
                    >
                      {state.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </nav>

          <div className="top-actions">
            <button
              className="icon-btn"
              onClick={loadNews}
              title="Refresh news"
            >
              ↻
            </button>

            <button
              className="menu-btn"
              onClick={() =>
                setMobileMenu(
                  (value) => !value
                )
              }
            >
              ☰
            </button>
          </div>

        </div>
      </header>

      {/* ================= NEWS STAGE ================= */}

      <main
        id="top"
        className="news-stage"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >

        {/* Background */}
        <div className="ambient-background">
          {activeArticle?.image && (
            <img
              key={activeArticle.image}
              src={activeArticle.image}
              alt=""
            />
          )}
        </div>

        <div className="ambient-overlay" />

        {/* Stage information */}
        <div className="stage-top">
          <div className="live-indicator">
            <span className="live-dot" />
            ISTV LIVE
          </div>

          <div className="story-counter">
            {filteredArticles.length
              ? `${activeStory + 1} / ${
                  filteredArticles.length
                }${hasMore ? "+" : ""}`
              : "0 / 0"}
          </div>
        </div>

        {/* Center Branding */}
        <div className="stage-brand">
          <span>
            INDIA'S DIGITAL NEWS NETWORK
          </span>

          <h1>ISTV</h1>

          <p>India States TV</p>
        </div>

        {/* ================= NEWS CARD ================= */}

        {loading ? (
          <div className="loading-card">
            <div className="loading-spinner" />
            <span>
              Loading latest news...
            </span>
          </div>
        ) : error ? (
          <div className="glass-error">
            <strong>
              News feed unavailable
            </strong>

            <span>{error}</span>

            <button onClick={loadNews}>
              Try again
            </button>
          </div>
        ) : activeArticle ? (
          <article
            key={activeArticle.id}
            className="floating-news-card"
          >

            {/* IMAGE */}
            <div className="floating-image">
              {activeArticle.image ? (
                <img
                  src={activeArticle.image}
                  alt=""
                  onError={(event) => {
                    event.currentTarget.style.display =
                      "none";
                  }}
                />
              ) : (
                <div className="image-fallback">
                  <span>ISTV</span>
                </div>
              )}

              <div className="image-gradient" />

              <span className="state-pill">
                {activeArticle.state ||
                  selectedStateName ||
                  "INDIA"}
              </span>
            </div>

            {/* CONTENT */}
            <div className="floating-content">

              {/* FIXED HEADER */}
              <div className="article-header">

                <div className="article-meta">
                  <span>
                    {activeArticle.source}
                  </span>

                  <span className="meta-dot">
                    •
                  </span>

                  <span>
                    {formatTime(
                      activeArticle.publishedAt
                    )}
                  </span>
                </div>

                <h2>
                  {activeArticle.title}
                </h2>

              </div>

              {/* ONLY THIS AREA SCROLLS */}
              <div
                ref={articleScrollRef}
                className="article-scroll"
              >
                {activeArticle.description && (
                  <p className="article-description">
                    {
                      activeArticle.description
                    }
                  </p>
                )}

                {activeArticle.content && (
                  <div className="article-body">
                    {activeArticle.content}
                  </div>
                )}
              </div>

              {/* ALWAYS VISIBLE ACTION BAR */}
              <div className="article-actions">

                <a
                  href={activeArticle.url}
                  target="_blank"
                  rel="noreferrer"
                  className="read-story"
                >
                  <span>
                    Read Full Story
                  </span>

                  <span className="read-arrow">
                    ↗
                  </span>
                </a>

                <span className="source-label">
                  VIA{" "}
                  {activeArticle.source}
                </span>

              </div>

            </div>
          </article>
        ) : (
          <div className="glass-error">
            No news available right now.
          </div>
        )}

        {/* ================= STORY NAVIGATION ================= */}

        <button
          className="story-navigation previous"
          onClick={() =>
            changeStory(-1)
          }
          aria-label="Previous story"
        >
          ↑
        </button>

        <button
          className="story-navigation next"
          onClick={() =>
            changeStory(1)
          }
          aria-label="Next story"
        >
          ↓
        </button>

        {/* ================= SEARCH ================= */}

        <div className="floating-search">
          <span>⌕</span>

          <input
            value={search}
            onChange={(event) => {
              setSearch(
                event.target.value
              );
              setActiveStory(0);
            }}
            placeholder="Search ISTV news..."
          />

          {search && (
            <button
              onClick={() => {
                setSearch("");
                setActiveStory(0);
              }}
            >
              ×
            </button>
          )}
        </div>

        {/* ================= CATEGORY DOCK ================= */}

        <div className="category-dock">
          {CATEGORIES.map((item) => (
            <button
              key={item.id}
              className={
                category === item.id &&
                !selectedState
                  ? "dock-category active"
                  : "dock-category"
              }
              onClick={() =>
                selectCategory(
                  item.id
                )
              }
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* ================= SWIPE ================= */}

        <div className="swipe-hint">
          <span className="swipe-arrow">
            ↑
          </span>

          SWIPE TO EXPLORE

          <span className="swipe-arrow">
            ↓
          </span>
        </div>

        {/* ================= PROGRESS ================= */}

        <div className="story-progress">
          {filteredArticles
            .slice(
              0,
              Math.min(
                filteredArticles.length,
                12
              )
            )
            .map(
              (article, index) => (
                <button
                  key={`${article.id}-${index}`}
                  className={
                    index ===
                    activeStory
                      ? "progress-dot active"
                      : "progress-dot"
                  }
                  onClick={() =>
                    setActiveStory(
                      index
                    )
                  }
                  aria-label={`Story ${
                    index + 1
                  }`}
                />
              )
            )}
        </div>

        {loadingMore && (
          <div className="loading-more">
            <span className="loading-spinner small" />
            Loading more stories...
          </div>
        )}

      </main>

      {/* ================= FOOTER ================= */}

      <footer className="footer">
        <div className="container footer-inner">

          <div>
            <div className="footer-brand">
              ISTV
            </div>

            <p>
              India States TV · National &
              Regional News
            </p>
          </div>

          <div className="footer-meta">
            © {new Date().getFullYear()} ISTV
          </div>

        </div>
      </footer>
    </div>
  );
}

export default App;