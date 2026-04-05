import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AuthContext } from '../../context/AuthContext';
import useAppLanguage from '../../hooks/useAppLanguage';
import {
  applyCenFriendFeedAction,
  applyCenFriendVideoAction,
  cancelOutgoingAccountRequest,
  getAccountConnections,
  getAccountNetworkSuggestions,
  getCenFriendSocialHubState,
  getIncomingAccountRequests,
  getOutgoingAccountRequests,
  removeAccountConnection,
  respondToAccountConnectionRequest,
  saveCenFriendSocialHubState,
  sendAccountConnectionRequest,
} from '../../services/api';

const roleLabel = (value = '') => {
  const cleaned = String(value || '').trim();
  if (!cleaned) return 'Unknown';
  if (cleaned === 'local_buyer') return 'Local Buyer';
  if (cleaned === 'equipment_owner') return 'Equipment Owner';
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
};

const CENFRIEND_CHAT_STORAGE_KEY = 'cenfriend_dm_threads_v1';

const getConnectionChatId = (connection = {}) => String(
  connection?.connected_user_id
  || connection?.user_id
  || connection?.id
  || connection?.email
  || connection?.request_id
  || ''
);

const getConversationKey = (myId, peerId) => [String(myId || ''), String(peerId || '')].sort().join('::');

const CENFRIEND_SIDEBAR_ITEMS = [
  { key: 'videos', label: 'Home', icon: '🏠' },
  { key: 'shorts', label: 'Shorts', icon: '🎥' },
  { key: 'network', label: 'Network', icon: '👥' },
  { key: 'chat', label: 'Chat', icon: '💬' },
  { key: 'dashboard', label: 'Dashboard', icon: '📊' },
];

const CENFRIEND_CATEGORIES = ['All', 'Shorts', 'Crop Tips', 'Mandi', 'Weather', 'Disease'];

const DISCOVER_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'creators', label: 'Active Creators' },
  { key: 'same_crop', label: 'Same Crop Farmers' },
  { key: 'nearby', label: 'Nearby Users' },
  { key: 'buyers_workers', label: 'Buyers / Workers' },
];

const CENFRIEND_DEMO_VIDEOS = [
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/bee.mp4',
  'https://www.w3schools.com/html/mov_bbb.mp4',
];

const inferProfileBadge = (person = {}) => {
  const role = String(person?.role || '').toLowerCase();
  if (role === 'farmer') return 'Verified Farmer';
  if (role === 'buyer' || role === 'local_buyer') return 'Trusted Buyer';
  if (role === 'worker') return 'Top Rated Worker';
  return 'Trusted Member';
};

const inferDiscoverLabel = (person = {}) => {
  const role = String(person?.role || '').toLowerCase();
  if (role === 'farmer') return '🔥 Trending';
  if (role === 'buyer' || role === 'local_buyer') return '⭐ Top Rated';
  return '🎥 Video Creator';
};

const buildAiAssistForMessage = (message, candidates = []) => {
  const q = String(message || '').toLowerCase();
  const aiTriggers = ['disease', 'rog', 'keeda', 'pest', 'fungal', 'infection', 'mitti', 'soil', 'price', 'mandi'];
  const shouldAssist = aiTriggers.some((item) => q.includes(item));
  if (!shouldAssist) return null;

  const picks = candidates.slice(0, 3).map((item) => ({
    id: item.id,
    name: item.name || item.email || 'User',
    role: roleLabel(item.role),
  }));

  return {
    text: 'AI advice: Problem ko jaldi solve karne ke liye nearby/expert users se connect karein.',
    suggestions: picks,
  };
};

const suggestedPeoplePool = (smartDiscover = [], recommendedPeople = []) => {
  const seen = new Set();
  const ordered = [...smartDiscover, ...recommendedPeople];
  return ordered.filter((item) => {
    const key = String(item?.id || item?.email || '');
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const readStoredChats = () => {
  try {
    const raw = localStorage.getItem(CENFRIEND_CHAT_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (_error) {
    return {};
  }
};

const CENFRIEND_UI = {
  hinglish: {
    pageTitle: 'CenFriend network for all users',
    pageDesc: 'Farmer, buyer, worker, transporter, store aur equipment owner sab ke saath direct network banao. Request bhejo, accept karo, DM/chat karo aur collaboration badhao.',
    connected: 'Connected',
    incoming: 'Incoming',
    outgoing: 'Outgoing',
    discover: 'Discover',
    roleFilter: 'Role filter',
    searchLabel: 'Search by name/email/location',
    searchPlaceholder: 'Jaise: Bihar, worker, mandi',
    searchBtn: 'Search',
    retry: 'Retry',
    refreshing: 'Network data refresh ho raha hai...',
    discoverAccounts: 'Discover Accounts',
    loggedInAs: 'Logged in as',
    smartRecommendations: 'Smart Recommendations',
    noMatching: 'Koi matching account nahi mila. Filter ya search change karke dekho.',
    unknownUser: 'Unnamed User',
    locationNotShared: 'Location not shared',
    connectAccount: 'Connect Account',
    connectedState: 'Connected',
    incomingState: 'Incoming request',
    outgoingState: 'Request sent',
    loginRequired: '🔐 Login required: Pehle login karein, phir CenFriend use kar sakte ho.',
    sessionExpired: '⚠️ Session expired: Token nahi mila. Pehle dobara login karein.',
    networkLoadFail: 'Network data load nahi ho paaya.',
    authFailed: '❌ Authentication failed: Session expired ya token invalid hai. Dobara login karein aur phir koshish karein.',
    accessDenied: '⛔ Access denied: Aapke paas CenFriend access nahi hai.',
    networkError: '📡 Network error: Backend server se connect nahi ho paya. Kripya internet check karein.',
    you: 'You',
    defaultUser: 'User',
    statusStoryBroadcast: 'CenFriend story update sab connected users ko bhej diya gaya.',
    statusSendingRequest: 'Request bheja ja raha hai...',
    statusAcceptingRequest: 'Request accept kiya ja raha hai...',
    statusRejectingRequest: 'Request reject kiya ja raha hai...',
    statusRequestAccepted: 'Request accept ho gaya, account connect ho gaye.',
    statusRequestRejected: 'Request reject kar diya gaya.',
    statusRemovingConnection: 'Connection remove kiya ja raha hai...',
    statusConnectionRemoved: 'Connection remove ho gaya.',
    statusCancellingOutgoing: 'Outgoing request cancel kiya ja raha hai...',
    statusOutgoingCancelled: 'Outgoing request cancel ho gaya.',
    errSendRequest: 'Request bhejne me issue aa gaya.',
    errUpdateRequest: 'Request update nahi ho paaya.',
    errRemoveConnection: 'Connection remove nahi ho paaya.',
    errCancelOutgoing: 'Outgoing request cancel nahi ho paaya.',
    confirmRemoveConnection: 'Kya aap sure ho ki ye connection remove karna hai?',
    confirmCancelOutgoing: 'Pending request cancel karna hai?',
    chatTitle: '💬 CenFriend Direct',
    chatBadge: 'CenFriend chats',
    broadcastLabel: 'Broadcast story update to all connections',
    storyPlaceholder: 'Aaj ka update likho...',
    share: 'Share',
    noChatConnections: 'Chat start karne ke liye pehle connections banao.',
    selectUserToChat: 'Connected user select karo aur chat start karo.',
    noMessagesYet: 'No messages yet. First DM bhejo 👇',
    messagePlaceholderSelect: 'Select a user to chat',
    send: 'Send',
    incomingTitle: 'Incoming Requests',
    noIncoming: 'Abhi koi incoming request nahi hai.',
    accept: 'Accept',
    reject: 'Reject',
    connectedTitle: 'Connected Accounts',
    noConnected: 'Abhi tak koi account connected nahi hai.',
    mutualConnected: 'Mutual Connected',
    message: 'Message',
    remove: 'Remove',
    removing: 'Removing...',
    outgoingTitle: 'Outgoing Requests',
    noOutgoing: 'Aapne abhi koi pending request nahi bheji.',
    pending: 'Pending',
    cancel: 'Cancel',
    cancelling: 'Cancelling...',
  },
  en: {
    pageTitle: 'CenFriend network for all users',
    pageDesc: 'Connect with farmers, buyers, workers, transporters, stores, and equipment owners. Send requests, accept, and chat quickly.',
    connected: 'Connected',
    incoming: 'Incoming',
    outgoing: 'Outgoing',
    discover: 'Discover',
    roleFilter: 'Role filter',
    searchLabel: 'Search by name/email/location',
    searchPlaceholder: 'e.g. Bihar, worker, mandi',
    searchBtn: 'Search',
    retry: 'Retry',
    refreshing: 'Refreshing network data...',
    discoverAccounts: 'Discover Accounts',
    loggedInAs: 'Logged in as',
    smartRecommendations: 'Smart Recommendations',
    noMatching: 'No matching account found. Try changing filters/search.',
    unknownUser: 'Unnamed User',
    locationNotShared: 'Location not shared',
    connectAccount: 'Connect Account',
    connectedState: 'Connected',
    incomingState: 'Incoming request',
    outgoingState: 'Request sent',
    loginRequired: '🔐 Login required: Please sign in first to use CenFriend.',
    sessionExpired: '⚠️ Session expired: Token not found. Please sign in again.',
    networkLoadFail: 'Unable to load network data.',
    authFailed: '❌ Authentication failed: Session expired or token invalid. Please log in again and retry.',
    accessDenied: '⛔ Access denied: You do not have CenFriend access.',
    networkError: '📡 Network error: Could not connect to backend server. Please check your internet.',
    you: 'You',
    defaultUser: 'User',
    statusStoryBroadcast: 'CenFriend story update sent to all connected users.',
    statusSendingRequest: 'Sending request...',
    statusAcceptingRequest: 'Accepting request...',
    statusRejectingRequest: 'Rejecting request...',
    statusRequestAccepted: 'Request accepted, accounts are now connected.',
    statusRequestRejected: 'Request rejected.',
    statusRemovingConnection: 'Removing connection...',
    statusConnectionRemoved: 'Connection removed.',
    statusCancellingOutgoing: 'Cancelling outgoing request...',
    statusOutgoingCancelled: 'Outgoing request cancelled.',
    errSendRequest: 'Could not send request.',
    errUpdateRequest: 'Could not update request.',
    errRemoveConnection: 'Could not remove connection.',
    errCancelOutgoing: 'Could not cancel outgoing request.',
    confirmRemoveConnection: 'Are you sure you want to remove this connection?',
    confirmCancelOutgoing: 'Cancel this pending request?',
    chatTitle: '💬 CenFriend Direct',
    chatBadge: 'CenFriend chats',
    broadcastLabel: 'Broadcast story update to all connections',
    storyPlaceholder: 'Write today\'s update...',
    share: 'Share',
    noChatConnections: 'Create connections first to start chatting.',
    selectUserToChat: 'Select a connected user and start chatting.',
    noMessagesYet: 'No messages yet. Send the first DM 👇',
    messagePlaceholderSelect: 'Select a user to chat',
    send: 'Send',
    incomingTitle: 'Incoming Requests',
    noIncoming: 'No incoming requests right now.',
    accept: 'Accept',
    reject: 'Reject',
    connectedTitle: 'Connected Accounts',
    noConnected: 'No connected accounts yet.',
    mutualConnected: 'Mutual Connected',
    message: 'Message',
    remove: 'Remove',
    removing: 'Removing...',
    outgoingTitle: 'Outgoing Requests',
    noOutgoing: 'You have not sent any pending requests yet.',
    pending: 'Pending',
    cancel: 'Cancel',
    cancelling: 'Cancelling...',
  },
  hi: {
    pageTitle: 'सभी यूज़र के लिए CenFriend नेटवर्क',
    pageDesc: 'किसान, खरीदार, वर्कर, ट्रांसपोर्टर, स्टोर और उपकरण मालिक से जुड़ें। रिक्वेस्ट भेजें, स्वीकार करें और तुरंत चैट करें।',
    connected: 'जुड़े हुए',
    incoming: 'इनकमिंग',
    outgoing: 'आउटगोइंग',
    discover: 'खोजें',
    roleFilter: 'रोल फ़िल्टर',
    searchLabel: 'नाम/ईमेल/स्थान से खोजें',
    searchPlaceholder: 'जैसे: बिहार, वर्कर, मंडी',
    searchBtn: 'खोजें',
    retry: 'दोबारा प्रयास',
    refreshing: 'नेटवर्क डेटा रिफ्रेश हो रहा है...',
    discoverAccounts: 'अकाउंट खोजें',
    loggedInAs: 'लॉगिन यूज़र',
    smartRecommendations: 'स्मार्ट सुझाव',
    noMatching: 'कोई मिलान अकाउंट नहीं मिला। फ़िल्टर/खोज बदलें।',
    unknownUser: 'अज्ञात यूज़र',
    locationNotShared: 'स्थान साझा नहीं',
    connectAccount: 'अकाउंट कनेक्ट करें',
    connectedState: 'जुड़ा हुआ',
    incomingState: 'इनकमिंग रिक्वेस्ट',
    outgoingState: 'रिक्वेस्ट भेजी गई',
    loginRequired: '🔐 लॉगिन आवश्यक: पहले लॉगिन करें, फिर CenFriend उपयोग करें।',
    sessionExpired: '⚠️ सेशन समाप्त: टोकन नहीं मिला। कृपया दोबारा लॉगिन करें।',
    networkLoadFail: 'नेटवर्क डेटा लोड नहीं हो पाया।',
    authFailed: '❌ प्रमाणीकरण विफल: सेशन समाप्त या टोकन अमान्य है। कृपया दोबारा लॉगिन करें।',
    accessDenied: '⛔ एक्सेस अस्वीकृत: आपके पास CenFriend एक्सेस नहीं है।',
    networkError: '📡 नेटवर्क त्रुटि: बैकएंड सर्वर से कनेक्ट नहीं हो पाया। कृपया इंटरनेट जांचें।',
    you: 'आप',
    defaultUser: 'यूज़र',
    statusStoryBroadcast: 'CenFriend स्टोरी अपडेट सभी कनेक्टेड यूज़र्स को भेज दिया गया।',
    statusSendingRequest: 'रिक्वेस्ट भेजी जा रही है...',
    statusAcceptingRequest: 'रिक्वेस्ट स्वीकार की जा रही है...',
    statusRejectingRequest: 'रिक्वेस्ट अस्वीकार की जा रही है...',
    statusRequestAccepted: 'रिक्वेस्ट स्वीकार हो गई, अकाउंट जुड़ गए।',
    statusRequestRejected: 'रिक्वेस्ट अस्वीकार कर दी गई।',
    statusRemovingConnection: 'कनेक्शन हटाया जा रहा है...',
    statusConnectionRemoved: 'कनेक्शन हटा दिया गया।',
    statusCancellingOutgoing: 'आउटगोइंग रिक्वेस्ट रद्द की जा रही है...',
    statusOutgoingCancelled: 'आउटगोइंग रिक्वेस्ट रद्द हो गई।',
    errSendRequest: 'रिक्वेस्ट भेजने में समस्या आई।',
    errUpdateRequest: 'रिक्वेस्ट अपडेट नहीं हो पाया।',
    errRemoveConnection: 'कनेक्शन हटाया नहीं जा सका।',
    errCancelOutgoing: 'आउटगोइंग रिक्वेस्ट रद्द नहीं हो पाई।',
    confirmRemoveConnection: 'क्या आप वाकई यह कनेक्शन हटाना चाहते हैं?',
    confirmCancelOutgoing: 'क्या यह पेंडिंग रिक्वेस्ट रद्द करनी है?',
    chatTitle: '💬 CenFriend डायरेक्ट',
    chatBadge: 'CenFriend चैट्स',
    broadcastLabel: 'सभी कनेक्शनों को स्टोरी अपडेट भेजें',
    storyPlaceholder: 'आज का अपडेट लिखें...',
    share: 'शेयर',
    noChatConnections: 'चैट शुरू करने के लिए पहले कनेक्शन बनाएं।',
    selectUserToChat: 'कनेक्टेड यूज़र चुनें और चैट शुरू करें।',
    noMessagesYet: 'अभी कोई संदेश नहीं है। पहला DM भेजें 👇',
    messagePlaceholderSelect: 'चैट के लिए यूज़र चुनें',
    send: 'भेजें',
    incomingTitle: 'इनकमिंग रिक्वेस्ट्स',
    noIncoming: 'अभी कोई इनकमिंग रिक्वेस्ट नहीं है।',
    accept: 'स्वीकारें',
    reject: 'अस्वीकारें',
    connectedTitle: 'कनेक्टेड अकाउंट्स',
    noConnected: 'अभी तक कोई अकाउंट कनेक्ट नहीं है।',
    mutualConnected: 'म्यूचुअल कनेक्टेड',
    message: 'मैसेज',
    remove: 'हटाएं',
    removing: 'हटाया जा रहा है...',
    outgoingTitle: 'आउटगोइंग रिक्वेस्ट्स',
    noOutgoing: 'आपने अभी कोई पेंडिंग रिक्वेस्ट नहीं भेजी।',
    pending: 'पेंडिंग',
    cancel: 'रद्द करें',
    cancelling: 'रद्द किया जा रहा है...',
  },
};

const AccountNetwork = () => {
  const { user } = useContext(AuthContext);
  const appLanguage = useAppLanguage();
  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('videos');
  const [activeCategory, setActiveCategory] = useState('All');
  const [isSidebarVisible, setIsSidebarVisible] = useState(true);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isContentScrolled, setIsContentScrolled] = useState(false);
  const [roleFilter, setRoleFilter] = useState('all');
  const [discoverFilter, setDiscoverFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [incoming, setIncoming] = useState([]);
  const [outgoing, setOutgoing] = useState([]);
  const [connections, setConnections] = useState([]);
  const [removingConnectionId, setRemovingConnectionId] = useState(null);
  const [cancellingRequestId, setCancellingRequestId] = useState(null);
  const [selectedChatId, setSelectedChatId] = useState('');
  const [chatText, setChatText] = useState('');
  const [chatImageUrl, setChatImageUrl] = useState('');
  const [chatVideoUrl, setChatVideoUrl] = useState('');
  const [chatLocation, setChatLocation] = useState('');
  const [dmThreads, setDmThreads] = useState(() => readStoredChats());
  const [storyText, setStoryText] = useState('Aaj mandi rate dekh liya, aapne?');
  const [stories, setStories] = useState([]);
  const [feedComposer, setFeedComposer] = useState('');
  const [feedVideoUrl, setFeedVideoUrl] = useState('');
  const [feedImageUrl, setFeedImageUrl] = useState('');
  const [feedPosts, setFeedPosts] = useState([]);
  const [videoStats, setVideoStats] = useState({});
  const [socialLoaded, setSocialLoaded] = useState(false);
  const [activeShortIndex, setActiveShortIndex] = useState(0);
  const [shortsMuted, setShortsMuted] = useState(true);
  const [shortLikeFlashIndex, setShortLikeFlashIndex] = useState(-1);
  const [isShortsImmersive, setIsShortsImmersive] = useState(false);
  const chatListRef = useRef(null);
  const shortsContainerRef = useRef(null);
  const saveTimerRef = useRef(null);
  const lastShortTapRef = useRef({ index: -1, time: 0 });

  const myChatIdentity = useMemo(() => String(user?.id || user?.email || 'guest-user'), [user?.id, user?.email]);
  const ui = useMemo(() => {
    if (appLanguage === 'hi') return CENFRIEND_UI.hi;
    if (appLanguage === 'en') return CENFRIEND_UI.en;
    return CENFRIEND_UI.en;
  }, [appLanguage]);

  const loadNetworkData = async () => {
    try {
      setLoading(true);
      setError('');
      
      // Check if user is authenticated before making API calls
      if (!user) {
        setError(ui.loginRequired);
        setLoading(false);
        return;
      }

      // Check if token exists in localStorage
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      if (!token) {
        setError(ui.sessionExpired);
        setLoading(false);
        return;
      }

      const [suggestionRes, incomingRes, outgoingRes, connectionRes] = await Promise.all([
        getAccountNetworkSuggestions({ role: roleFilter, query, limit: 60 }),
        getIncomingAccountRequests(),
        getOutgoingAccountRequests(),
        getAccountConnections(),
      ]);

      setSuggestions(suggestionRes?.data?.users || []);
      setIncoming(incomingRes?.data?.requests || []);
      setOutgoing(outgoingRes?.data?.requests || []);
      setConnections(connectionRes?.data?.connections || []);
    } catch (err) {
      const statusCode = err?.response?.status;
      const detail = err?.response?.data?.detail || ui.networkLoadFail;
      
      if (statusCode === 401) {
        setError(ui.authFailed);
      } else if (statusCode === 403) {
        setError(ui.accessDenied);
      } else if (err.message === 'Network Error') {
        setError(ui.networkError);
      } else {
        setError(`Error: ${detail}`);
      }
      
      console.error('Network data load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNetworkData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roleFilter, ui]);

  useEffect(() => {
    try {
      localStorage.setItem(CENFRIEND_CHAT_STORAGE_KEY, JSON.stringify(dmThreads));
    } catch (_error) {
      // Ignore local storage write failures.
    }
  }, [dmThreads]);

  useEffect(() => {
    if (!connections.length) {
      setSelectedChatId('');
      return;
    }

    const hasSelected = connections.some((item) => getConnectionChatId(item) === selectedChatId);
    if (!hasSelected) {
      setSelectedChatId(getConnectionChatId(connections[0]));
    }
  }, [connections, selectedChatId]);

  useEffect(() => {
    if (chatListRef.current) {
      chatListRef.current.scrollTop = chatListRef.current.scrollHeight;
    }
  }, [selectedChatId, dmThreads]);

  useEffect(() => {
    let cancelled = false;
    const loadSocialHub = async () => {
      if (!user) return;
      try {
        const res = await getCenFriendSocialHubState();
        const state = res?.data?.state || {};
        if (cancelled) return;
        if (Array.isArray(state.videos) && state.videos.length) {
          // Reserved for backend-driven video feed snapshots.
        }
        if (Array.isArray(state.stories)) setStories(state.stories);
        if (Array.isArray(state.feed_posts)) setFeedPosts(state.feed_posts);
        if (state.dm_threads && typeof state.dm_threads === 'object') setDmThreads(state.dm_threads);
        if (state.video_stats && typeof state.video_stats === 'object') setVideoStats(state.video_stats);
      } catch (_err) {
        // Keep local UX even when persistence endpoint is temporarily unavailable.
      } finally {
        if (!cancelled) setSocialLoaded(true);
      }
    };
    loadSocialHub();

    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    if (!socialLoaded || !user) return;

    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = window.setTimeout(() => {
      saveCenFriendSocialHubState({
        stories,
        feed_posts: feedPosts,
        dm_threads: dmThreads,
        video_stats: videoStats,
      }).catch(() => {
        // Silent fail: local state still works.
      });
    }, 450);

    return () => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, [socialLoaded, user, stories, feedPosts, dmThreads, videoStats]);

  useEffect(() => {
    const storySeeds = connections.slice(0, 8).map((item, idx) => {
      const chatId = getConnectionChatId(item);
      return {
      id: `story-${chatId}-${idx}`,
      userId: chatId,
      name: item.name || item.email || ui.defaultUser,
      role: roleLabel(item.role),
      text: idx % 2 === 0 ? 'Aaj mandi rate update kiya.' : 'Field condition update shared.',
      postedAt: new Date(Date.now() - (idx + 1) * 3600 * 1000).toISOString(),
      seen: idx % 3 === 0,
      };
    });
    setStories(storySeeds);

    setFeedPosts((prev) => {
      if (prev.length) return prev;
      return storySeeds.slice(0, 4).map((story, idx) => ({
        id: `seed-post-${idx}`,
        userId: story.userId,
        author: story.name,
        role: story.role,
        text: story.text,
        mediaType: idx % 2 === 0 ? 'video' : 'image',
        mediaUrl: idx % 2 === 0
          ? CENFRIEND_DEMO_VIDEOS[idx % CENFRIEND_DEMO_VIDEOS.length]
          : 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=1200&q=60',
        likes: 12 + idx * 3,
        comments: 2 + idx,
        createdAt: story.postedAt,
      }));
    });
  }, [connections, ui.defaultUser]);

  const recommendedPeople = useMemo(
    () => suggestions.filter((person) => person.relation_status === 'none').slice(0, 4),
    [suggestions]
  );

  const smartDiscover = useMemo(() => {
    const base = suggestions.map((person, idx) => {
      const isCreator = idx % 2 === 0;
      const sameCrop = idx % 3 === 0;
      const nearby = idx % 4 !== 0;
      return {
        ...person,
        isCreator,
        sameCrop,
        nearby,
        profileBadge: inferProfileBadge(person),
        discoverLabel: inferDiscoverLabel(person),
        rating: (4.2 + ((idx % 5) * 0.15)).toFixed(1),
        followers: 120 + idx * 17,
        totalVideos: 5 + (idx % 8),
      };
    });

    if (discoverFilter === 'creators') return base.filter((item) => item.isCreator);
    if (discoverFilter === 'same_crop') return base.filter((item) => item.sameCrop);
    if (discoverFilter === 'nearby') return base.filter((item) => item.nearby);
    if (discoverFilter === 'buyers_workers') {
      return base.filter((item) => ['buyer', 'local_buyer', 'worker'].includes(String(item.role || '').toLowerCase()));
    }
    return base;
  }, [discoverFilter, suggestions]);

  const videoFeed = useMemo(() => {
    const basePeople = smartDiscover.length ? smartDiscover : suggestions;
    return basePeople.slice(0, 10).map((person, idx) => ({
      id: `video-${person.id || idx}`,
      ownerId: person.id,
      ownerName: person.name || person.email || ui.defaultUser,
      ownerRole: roleLabel(person.role),
      caption: `Field update: ${person.location || 'India'} me aaj ka crop progress aur mandi insight.`,
      src: CENFRIEND_DEMO_VIDEOS[idx % CENFRIEND_DEMO_VIDEOS.length],
      relationStatus: person.relation_status,
    }));
  }, [smartDiscover, suggestions, ui.defaultUser]);

  const connectedChatUsers = useMemo(
    () => connections.map((item) => ({
      ...item,
      chatId: getConnectionChatId(item),
    })),
    [connections]
  );

  const activeChatUser = useMemo(
    () => connectedChatUsers.find((item) => item.chatId === selectedChatId) || null,
    [connectedChatUsers, selectedChatId]
  );

  const activeConversationKey = useMemo(
    () => (activeChatUser ? getConversationKey(myChatIdentity, activeChatUser.chatId) : ''),
    [activeChatUser, myChatIdentity]
  );

  const activeChatMessages = useMemo(
    () => (activeConversationKey ? dmThreads[activeConversationKey] || [] : []),
    [activeConversationKey, dmThreads]
  );

  const chatAiSuggestions = useMemo(
    () => suggestedPeoplePool(smartDiscover, recommendedPeople),
    [smartDiscover, recommendedPeople]
  );

  const filteredVideoFeed = useMemo(() => {
    const q = String(query || '').trim().toLowerCase();
    return videoFeed.filter((video) => {
      const hay = `${video.caption || ''} ${video.ownerName || ''} ${video.ownerRole || ''}`.toLowerCase();
      const categoryMatches = activeCategory === 'All' || hay.includes(activeCategory.toLowerCase()) || (activeCategory === 'Shorts' && (video.caption || '').toLowerCase().includes('field'));
      const queryMatches = !q || hay.includes(q);
      return categoryMatches && queryMatches;
    });
  }, [videoFeed, activeCategory, query]);

  const matchedUsers = useMemo(() => {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return [];
    return suggestions
      .filter((person) => {
        const hay = `${person.name || ''} ${person.email || ''} ${person.location || ''} ${person.role || ''}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 5);
  }, [query, suggestions]);

  const aiSearchAssist = useMemo(() => {
    if (!String(query || '').trim()) return null;
    return buildAiAssistForMessage(query, chatAiSuggestions);
  }, [query, chatAiSuggestions]);

  const sendDirectMessage = () => {
    const text = chatText.trim();
    if ((!text && !chatImageUrl && !chatVideoUrl && !chatLocation) || !activeChatUser) return;

    const messagePayload = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      senderId: myChatIdentity,
      senderName: user?.name || user?.email || ui.you,
      text,
      imageUrl: chatImageUrl || '',
      videoUrl: chatVideoUrl || '',
      locationText: chatLocation || '',
      sentAt: new Date().toISOString(),
    };

    const aiAssist = buildAiAssistForMessage(text, chatAiSuggestions);

    setDmThreads((prev) => {
      const current = prev[activeConversationKey] || [];
      const withUserMessage = [...current, messagePayload];

      if (!aiAssist) {
        return {
          ...prev,
          [activeConversationKey]: withUserMessage,
        };
      }

      const aiMessage = {
        id: `${Date.now()}-ai-${Math.random().toString(16).slice(2)}`,
        senderId: 'cenfriend-ai',
        senderName: 'CenFriend AI',
        text: aiAssist.text,
        sentAt: new Date().toISOString(),
        isAi: true,
        aiSuggestions: aiAssist.suggestions,
      };

      return {
        ...prev,
        [activeConversationKey]: [...withUserMessage, aiMessage],
      };
    });
    setChatText('');
    setChatImageUrl('');
    setChatVideoUrl('');
    setChatLocation('');
  };

  const sendStoryBroadcast = () => {
    const text = storyText.trim();
    if (!text || connectedChatUsers.length === 0) return;

    const nowIso = new Date().toISOString();

    setDmThreads((prev) => {
      const next = { ...prev };
      connectedChatUsers.forEach((peer) => {
        const key = getConversationKey(myChatIdentity, peer.chatId);
        const current = next[key] || [];
        next[key] = [
          ...current,
          {
            id: `${Date.now()}-${peer.chatId}`,
            senderId: myChatIdentity,
            senderName: user?.name || user?.email || ui.you,
            text: `📣 Story update: ${text}`,
            sentAt: nowIso,
          },
        ];
      });
      return next;
    });
    setStatusText(ui.statusStoryBroadcast);

    setStories((prev) => [
      {
        id: `story-me-${Date.now()}`,
        userId: myChatIdentity,
        name: user?.name || user?.email || ui.you,
        role: roleLabel(user?.role),
        text,
        postedAt: new Date().toISOString(),
        seen: false,
      },
      ...prev,
    ]);
  };

  const handleCreateFeedPost = (mode = 'post') => {
    const text = feedComposer.trim() || storyText.trim();
    if (!text && !feedImageUrl && !feedVideoUrl) return;

    const nextPost = {
      id: `feed-${Date.now()}`,
      userId: myChatIdentity,
      author: user?.name || user?.email || ui.you,
      role: roleLabel(user?.role),
      text,
      mediaType: mode === 'video' ? 'video' : (feedImageUrl ? 'image' : (feedVideoUrl ? 'video' : 'text')),
      mediaUrl: mode === 'video' ? (feedVideoUrl || CENFRIEND_DEMO_VIDEOS[0]) : (feedImageUrl || feedVideoUrl || ''),
      likes: 0,
      comments: 0,
      createdAt: new Date().toISOString(),
    };

    setFeedPosts((prev) => [nextPost, ...prev]);
    setFeedComposer('');
    setFeedImageUrl('');
    setFeedVideoUrl('');
    setStatusText('Feed post shared successfully.');
  };

  const handleVideoAction = (videoId, action) => {
    setVideoStats((prev) => {
      const current = prev[videoId] || { likes: 0, comments: 0, shares: 0, followed: false };
      if (action === 'like') return { ...prev, [videoId]: { ...current, likes: current.likes + 1 } };
      if (action === 'comment') return { ...prev, [videoId]: { ...current, comments: current.comments + 1 } };
      if (action === 'share') return { ...prev, [videoId]: { ...current, shares: current.shares + 1 } };
      if (action === 'follow') return { ...prev, [videoId]: { ...current, followed: !current.followed } };
      return prev;
    });

    applyCenFriendVideoAction({ videoId, action })
      .then((res) => {
        const stats = res?.data?.stats;
        if (stats) {
          setVideoStats((prev) => ({ ...prev, [videoId]: stats }));
        }
      })
      .catch(() => {
        // Keep optimistic UI if API fails.
      });
  };

  const handleFeedAction = (postId, action) => {
    if (!postId) return;

    let commentText = '';
    if (action === 'comment') {
      const asked = window.prompt('Comment likhein:');
      if (!asked || !asked.trim()) return;
      commentText = asked.trim();
    }

    setFeedPosts((prev) => prev.map((post) => {
      if (post.id !== postId) return post;
      if (action === 'like') return { ...post, likes: Number(post.likes || 0) + 1 };
      if (action === 'share') return { ...post, shares: Number(post.shares || 0) + 1 };
      if (action === 'comment') {
        const nextComments = [{ text: commentText, by: user?.name || user?.email || ui.you, at: new Date().toISOString() }, ...(post.recent_comments || [])].slice(0, 20);
        return { ...post, comments: Number(post.comments || 0) + 1, recent_comments: nextComments };
      }
      return post;
    }));

    applyCenFriendFeedAction({ postId, action, commentText })
      .then((res) => {
        const serverPost = res?.data?.post;
        if (serverPost) {
          setFeedPosts((prev) => prev.map((post) => (post.id === postId ? { ...post, ...serverPost } : post)));
        }
      })
      .catch(() => {
        // Keep optimistic UI if API fails.
      });
  };

  const attachToChat = (kind) => {
    if (kind === 'image') {
      const val = window.prompt('Image URL paste karein:');
      if (val) setChatImageUrl(val.trim());
      return;
    }
    if (kind === 'video') {
      const val = window.prompt('Video URL paste karein:');
      if (val) setChatVideoUrl(val.trim());
      return;
    }
    if (kind === 'location') {
      const val = window.prompt('Location text share karein (e.g., Supaul, Bihar):');
      if (val) setChatLocation(val.trim());
    }
  };

  const askAiInChat = () => {
    if (!activeChatUser) return;
    const aiAssist = buildAiAssistForMessage(chatText || 'General farming help', chatAiSuggestions);
    if (!aiAssist) {
      setStatusText('AI assist ke liye disease/soil/price related query likhein.');
      return;
    }
    const aiMessage = {
      id: `${Date.now()}-manual-ai`,
      senderId: 'cenfriend-ai',
      senderName: 'CenFriend AI',
      text: aiAssist.text,
      sentAt: new Date().toISOString(),
      isAi: true,
      aiSuggestions: aiAssist.suggestions,
    };
    setDmThreads((prev) => {
      const current = prev[activeConversationKey] || [];
      return {
        ...prev,
        [activeConversationKey]: [...current, aiMessage],
      };
    });
  };

  const askAiAboutVideo = (video) => {
    const question = window.prompt('Ask AI about this video:', `Is this helpful for ${video?.ownerRole || 'farmers'}?`);
    if (!question || !question.trim()) return;

    if (!connectedChatUsers.length) {
      setStatusText('AI answer ke liye pehle network me kisi user se connect karein.');
      return;
    }

    const targetChatId = selectedChatId || connectedChatUsers[0].chatId;
    const conversationKey = getConversationKey(myChatIdentity, targetChatId);
    const aiAssist = buildAiAssistForMessage(question, chatAiSuggestions);

    setSelectedChatId(targetChatId);
    setActiveTab('chat');
    setDmThreads((prev) => {
      const current = prev[conversationKey] || [];
      return {
        ...prev,
        [conversationKey]: [
          ...current,
          {
            id: `${Date.now()}-video-ai`,
            senderId: 'cenfriend-ai',
            senderName: 'CenFriend AI',
            text: aiAssist?.text || `AI summary for "${video?.caption || 'video'}": ${question.trim()} ke liye recommended practice follow karein aur local expert se verify karein.`,
            sentAt: new Date().toISOString(),
            isAi: true,
            aiSuggestions: aiAssist?.suggestions || [],
          },
        ],
      };
    });
  };

  const sendRequest = async (targetUserId) => {
    try {
      setError('');
      setStatusText(ui.statusSendingRequest);
      await sendAccountConnectionRequest({
        targetUserId,
        message: 'Namaste! Hum apne accounts connect karna chahte hain.',
      });
      setStatusText('');
      await loadNetworkData();
    } catch (err) {
      setError(err?.response?.data?.detail || ui.errSendRequest);
      setStatusText('');
    }
  };

  const respondRequest = async (requestId, action) => {
    try {
      setError('');
      setStatusText(action === 'accept' ? ui.statusAcceptingRequest : ui.statusRejectingRequest);
      await respondToAccountConnectionRequest(requestId, action);
      setStatusText(action === 'accept' ? ui.statusRequestAccepted : ui.statusRequestRejected);
      await loadNetworkData();
    } catch (err) {
      setError(err?.response?.data?.detail || ui.errUpdateRequest);
      setStatusText('');
    }
  };

  const handleRemoveConnection = async (requestId) => {
    const ok = window.confirm(ui.confirmRemoveConnection);
    if (!ok) return;

    try {
      setRemovingConnectionId(requestId);
      setError('');
      setStatusText(ui.statusRemovingConnection);
      await removeAccountConnection(requestId);
      setStatusText(ui.statusConnectionRemoved);
      await loadNetworkData();
    } catch (err) {
      setError(err?.response?.data?.detail || ui.errRemoveConnection);
      setStatusText('');
    } finally {
      setRemovingConnectionId(null);
    }
  };

  const handleCancelOutgoing = async (requestId) => {
    const ok = window.confirm(ui.confirmCancelOutgoing);
    if (!ok) return;

    try {
      setCancellingRequestId(requestId);
      setError('');
      setStatusText(ui.statusCancellingOutgoing);
      await cancelOutgoingAccountRequest(requestId);
      setStatusText(ui.statusOutgoingCancelled);
      await loadNetworkData();
    } catch (err) {
      setError(err?.response?.data?.detail || ui.errCancelOutgoing);
      setStatusText('');
    } finally {
      setCancellingRequestId(null);
    }
  };

  const getActionLabel = (relationStatus) => {
    if (relationStatus === 'connected') return ui.connectedState;
    if (relationStatus === 'incoming_pending') return ui.incomingState;
    if (relationStatus === 'outgoing_pending') return ui.outgoingState;
    return ui.connectAccount;
  };

  const canSendRequest = (relationStatus) => relationStatus === 'none';

  const dashboardStats = useMemo(() => {
    const likes = feedPosts.reduce((acc, post) => acc + Number(post.likes || 0), 0);
    const comments = feedPosts.reduce((acc, post) => acc + Number(post.comments || 0), 0);
    const shares = feedPosts.reduce((acc, post) => acc + Number(post.shares || 0), 0);
    const totalEngagement = likes + comments + shares;

    return {
      totalConnections: connections.length,
      pendingRequests: incoming.length + outgoing.length,
      totalVideos: videoFeed.length,
      totalPosts: feedPosts.length,
      totalEngagement,
    };
  }, [connections.length, incoming.length, outgoing.length, videoFeed.length, feedPosts]);

  const handleSidebarSelect = (tabKey) => {
    setActiveTab(tabKey);
    setIsMobileSidebarOpen(false);
  };

  const handleMainScroll = (event) => {
    const scrollTop = event.currentTarget.scrollTop;
    setIsContentScrolled(scrollTop > 12);
  };

  const handleShortsScroll = (event) => {
    const container = event.currentTarget;
    const cards = Array.from(container.querySelectorAll('[data-short-index]'));
    if (!cards.length) return;

    const containerRect = container.getBoundingClientRect();
    const centerY = containerRect.top + (containerRect.height / 2);
    let bestIndex = 0;
    let bestDistance = Number.POSITIVE_INFINITY;

    cards.forEach((card) => {
      const rect = card.getBoundingClientRect();
      const cardCenter = rect.top + (rect.height / 2);
      const distance = Math.abs(cardCenter - centerY);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestIndex = Number(card.getAttribute('data-short-index') || 0);
      }
    });

    setActiveShortIndex(bestIndex);
  };

  const handleShortCardTap = (videoId, index) => {
    const now = Date.now();
    const { index: prevIndex, time: prevTime } = lastShortTapRef.current;
    const isDoubleTap = prevIndex === index && (now - prevTime) < 320;

    if (isDoubleTap) {
      handleVideoAction(videoId, 'like');
      setShortLikeFlashIndex(index);
      window.setTimeout(() => setShortLikeFlashIndex(-1), 550);
      lastShortTapRef.current = { index: -1, time: 0 };
      return;
    }

    lastShortTapRef.current = { index, time: now };
  };

  const toggleShortFullscreen = (index) => {
    setIsShortsImmersive((prev) => !prev);
    setActiveShortIndex(index);
  };

  useEffect(() => {
    if (!isShortsImmersive) return;
    const target = shortsContainerRef.current?.querySelector(`[data-short-index="${activeShortIndex}"]`);
    target?.scrollIntoView({ behavior: 'instant', block: 'start' });
  }, [isShortsImmersive, activeShortIndex]);

  useEffect(() => {
    if (activeTab !== 'shorts') return;
    setActiveShortIndex(0);
  }, [activeTab, activeCategory, query]);

  useEffect(() => {
    if (activeTab !== 'shorts') return;
    const container = shortsContainerRef.current;
    if (!container) return;

    const videos = Array.from(container.querySelectorAll('video[data-short-video="1"]'));
    videos.forEach((videoEl, index) => {
      // Keep background videos muted to avoid overlapping audio.
      videoEl.muted = index === activeShortIndex ? shortsMuted : true;
      if (index === activeShortIndex) {
        const playPromise = videoEl.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {});
        }
      } else {
        videoEl.pause();
      }
    });
  }, [activeTab, activeShortIndex, filteredVideoFeed.length, shortsMuted]);

  return (
    <div className="h-[100dvh] w-full overflow-hidden bg-[radial-gradient(circle_at_top_right,_rgba(253,224,71,0.2),_transparent_30%),linear-gradient(180deg,#f8fafc_0%,#ecfeff_40%,#f8fafc_100%)]">
      <div className="flex h-full w-full flex-col">
        <header className={`z-30 border-b border-emerald-900/20 bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-600 px-4 shadow-lg backdrop-blur transition-all duration-300 sm:px-6 lg:px-8 ${isContentScrolled ? 'py-2' : 'py-3'}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button type="button" onClick={() => setActiveTab('videos')} className="text-left">
              <p className={`font-black text-white leading-none transition-all duration-300 ${isContentScrolled ? 'text-xl' : 'text-2xl'}`}>CenFriend</p>
              <p className={`text-emerald-100 transition-all duration-300 ${isContentScrolled ? 'text-[10px]' : 'text-[11px]'}`}>Social + Learning + Business</p>
            </button>

            <div className="w-full max-w-2xl">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search videos, creators, crop issues..."
                className="w-full rounded-full border border-white/30 bg-white/90 px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsMobileSidebarOpen((prev) => !prev)}
                className="rounded-xl bg-white/90 px-3 py-2 text-sm font-semibold text-emerald-800 xl:hidden"
              >
                ☰ Menu
              </button>
              <button
                type="button"
                onClick={() => setIsSidebarVisible((prev) => !prev)}
                className="hidden rounded-xl bg-white/90 px-3 py-2 text-sm font-semibold text-emerald-800 xl:inline-flex"
              >
                {isSidebarVisible ? 'Hide Menu' : 'Show Menu'}
              </button>
              <button type="button" onClick={() => setActiveTab('stories')} className="rounded-xl bg-white px-3 py-2 text-sm font-semibold text-emerald-700">+ New Post</button>
              <button type="button" className="h-10 w-10 rounded-full bg-white/20 text-white border border-white/30 font-bold">
                {String(user?.name || user?.email || 'U').slice(0, 1).toUpperCase()}
              </button>
            </div>
          </div>
        </header>

        <section className="mx-3 mt-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:mx-6 lg:mx-8">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {CENFRIEND_CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setActiveCategory(category)}
                className={`rounded-full px-4 py-2 text-sm font-bold whitespace-nowrap transition ${
                  activeCategory === category
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700'
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          {query.trim() && (
            <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
              <p className="text-xs font-semibold text-emerald-900">Smart search results</p>
              <p className="mt-1 text-xs text-emerald-800">Videos: {filteredVideoFeed.length} • Users: {matchedUsers.length} • AI: {aiSearchAssist ? 'Ready' : 'No suggestion yet'}</p>
              {matchedUsers.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {matchedUsers.map((person) => (
                    <button key={`smart-${person.id}`} type="button" onClick={() => sendRequest(person.id)} className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-xs font-semibold text-emerald-800">
                      {person.name || person.email} • {roleLabel(person.role)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {isMobileSidebarOpen && (
          <div className="fixed inset-0 z-40 xl:hidden">
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setIsMobileSidebarOpen(false)}
              className="absolute inset-0 bg-slate-900/45"
            />
            <aside className="absolute left-0 top-0 h-full w-[82%] max-w-[300px] border-r border-emerald-200 bg-white p-4 shadow-2xl">
              <div className="flex items-center justify-between">
                <p className="text-base font-black text-slate-900">CenFriend Menu</p>
                <button type="button" onClick={() => setIsMobileSidebarOpen(false)} className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">Close</button>
              </div>
              <div className="mt-4 space-y-2">
                {CENFRIEND_SIDEBAR_ITEMS.map((tab) => (
                  <button
                    key={`mobile-${tab.key}`}
                    type="button"
                    onClick={() => handleSidebarSelect(tab.key)}
                    className={`relative w-full rounded-xl px-3 py-2 text-left text-sm font-semibold transition ${
                      activeTab === tab.key
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700'
                    }`}
                  >
                    {activeTab === tab.key && <span className="absolute right-2 top-1/2 h-4 w-1 -translate-y-1/2 rounded-full bg-white" />}
                    <span className="mr-2">{tab.icon}</span>{tab.label}
                  </button>
                ))}
              </div>
            </aside>
          </div>
        )}

        <div className={`grid min-h-0 flex-1 grid-cols-1 gap-5 px-3 py-3 sm:px-6 lg:px-8 ${isSidebarVisible ? 'xl:grid-cols-[240px_minmax(0,1fr)]' : 'xl:grid-cols-[0px_minmax(0,1fr)]'}`}>
          <aside className={`hidden h-full overflow-y-auto rounded-3xl border border-slate-200 bg-white p-3 shadow-sm transition-all duration-300 sm:p-4 xl:block ${isSidebarVisible ? 'translate-x-0 opacity-100' : '-translate-x-6 opacity-0 pointer-events-none'}`}>
              <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">CenFriend Menu</p>
              <div className="space-y-2">
                {CENFRIEND_SIDEBAR_ITEMS.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => handleSidebarSelect(tab.key)}
                    className={`relative w-full rounded-xl px-3 py-2 text-left text-sm font-semibold transition ${
                      activeTab === tab.key
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700'
                    }`}
                  >
                    {activeTab === tab.key && <span className="absolute right-2 top-1/2 h-5 w-1 -translate-y-1/2 rounded-full bg-white" />}
                    <span className="mr-2">{tab.icon}</span>{tab.label}
                  </button>
                ))}
              </div>
          </aside>

          <div className="min-h-0 space-y-6 overflow-y-auto pr-1" onScroll={handleMainScroll}>
            {loading && (
              <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div key={`skeleton-${index}`} className="animate-pulse rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="h-32 rounded-xl bg-slate-200" />
                    <div className="mt-3 h-3 w-5/6 rounded bg-slate-200" />
                    <div className="mt-2 h-3 w-2/3 rounded bg-slate-100" />
                    <div className="mt-4 flex gap-2">
                      <div className="h-7 w-16 rounded-full bg-slate-200" />
                      <div className="h-7 w-16 rounded-full bg-slate-100" />
                      <div className="h-7 w-16 rounded-full bg-slate-100" />
                    </div>
                  </div>
                ))}
              </section>
            )}

        {activeTab === 'network' && (
          <section className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_320px] gap-5">
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xl font-black text-slate-900">{ui.discoverAccounts}</h2>
                  <p className="text-xs text-slate-500">{ui.loggedInAs} {user?.name || user?.email || ui.defaultUser}</p>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {DISCOVER_FILTERS.map((filter) => (
                    <button
                      key={filter.key}
                      type="button"
                      onClick={() => setDiscoverFilter(filter.key)}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold border transition ${
                        discoverFilter === filter.key
                          ? 'border-emerald-500 bg-emerald-600 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-300'
                      }`}
                    >
                      {filter.label}
                    </button>
                  ))}
                </div>
              </div>

              {recommendedPeople.length > 0 && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 shadow-sm">
                  <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">{ui.smartRecommendations}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {recommendedPeople.map((person) => (
                      <button
                        key={`recommended-${person.id}`}
                        type="button"
                        onClick={() => sendRequest(person.id)}
                        className="rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800"
                      >
                        {person.name || person.email} • {roleLabel(person.role)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(280px,1fr))]">
                {smartDiscover.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-500">
                    {ui.noMatching}
                  </div>
                )}
                {smartDiscover.map((person) => (
                  <article key={person.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_2px_8px_rgba(0,0,0,0.08)]">
                    <div className="flex items-center flex-wrap gap-2">
                      <p className="font-semibold text-slate-900">{person.name || ui.unknownUser}</p>
                      <span className="rounded-full bg-orange-100 text-orange-700 px-2 py-0.5 text-[10px] font-semibold">{person.discoverLabel}</span>
                      <span className="rounded-full bg-indigo-100 text-indigo-700 px-2 py-0.5 text-[10px] font-semibold">{person.profileBadge}</span>
                    </div>
                    <p className="mt-1 text-sm text-slate-600">{person.email}</p>
                    <p className="text-xs text-slate-500 mt-1">{roleLabel(person.role)} • {person.location || ui.locationNotShared}</p>
                    <p className="text-[11px] text-slate-600 mt-1">⭐ {person.rating} • {person.followers} followers • {person.totalVideos} videos</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={!canSendRequest(person.relation_status)}
                        onClick={() => sendRequest(person.id)}
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                          canSendRequest(person.relation_status)
                            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                            : 'bg-slate-100 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {getActionLabel(person.relation_status)}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const chatId = getConnectionChatId(person);
                          if (chatId) setSelectedChatId(chatId);
                          setActiveTab('chat');
                        }}
                        className="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
                      >
                        💬 Chat
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl border border-indigo-200 bg-gradient-to-b from-indigo-50 to-white p-4 shadow-sm">
                <h3 className="text-base font-bold text-slate-900">Profile snapshot</h3>
                <p className="mt-2 text-sm font-semibold text-indigo-900">{user?.name || user?.email || ui.defaultUser}</p>
                <p className="text-xs text-indigo-700 mt-1">Role: {roleLabel(user?.role)}</p>
                <p className="text-xs text-indigo-700">Total videos: {feedPosts.length}</p>
                <p className="text-xs text-indigo-700">Followers: {120 + connections.length * 8}</p>
                <p className="text-xs text-indigo-700">Rating: ⭐ {(4.3 + Math.min(0.6, connections.length * 0.05)).toFixed(1)}</p>
                <span className="mt-2 inline-flex rounded-full bg-white border border-indigo-200 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                  {roleLabel(user?.role).toLowerCase().includes('farmer') ? 'Verified Farmer' : 'Trusted Buyer'}
                </span>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <h3 className="text-base font-bold text-slate-900">{ui.incomingTitle}</h3>
                <div className="mt-3 space-y-2 max-h-52 overflow-auto pr-1">
                  {incoming.length === 0 && <p className="text-sm text-slate-500">{ui.noIncoming}</p>}
                  {incoming.map((item) => (
                    <div key={item.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <p className="font-semibold text-sm text-slate-900">{item.requester_name || item.requester_email}</p>
                      <p className="text-xs text-slate-600">{roleLabel(item.requester_role)} • {item.requester_email}</p>
                      <div className="mt-2 flex gap-2">
                        <button type="button" onClick={() => respondRequest(item.id, 'accept')} className="rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white">{ui.accept}</button>
                        <button type="button" onClick={() => respondRequest(item.id, 'reject')} className="rounded-md bg-rose-100 px-2.5 py-1 text-[11px] font-semibold text-rose-700">{ui.reject}</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <h3 className="text-base font-bold text-slate-900">{ui.connectedTitle}</h3>
                <div className="mt-3 space-y-2 max-h-44 overflow-auto pr-1">
                  {connections.length === 0 && <p className="text-sm text-slate-500">{ui.noConnected}</p>}
                  {connections.map((item) => (
                    <div key={item.request_id} className="rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-2">
                      <p className="text-sm font-semibold text-emerald-900">{item.name || item.email}</p>
                      <p className="text-[11px] text-emerald-700">{roleLabel(item.role)}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <h3 className="text-base font-bold text-slate-900">{ui.outgoingTitle}</h3>
                <div className="mt-3 space-y-2 max-h-44 overflow-auto pr-1">
                  {outgoing.length === 0 && <p className="text-sm text-slate-500">{ui.noOutgoing}</p>}
                  {outgoing.map((item) => (
                    <div key={item.id} className="rounded-lg border border-amber-100 bg-amber-50 px-3 py-2 flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-amber-900">{item.target_name || item.target_email}</p>
                        <p className="text-[11px] text-amber-800">{roleLabel(item.target_role)} • {ui.pending}</p>
                      </div>
                      <button type="button" onClick={() => handleCancelOutgoing(item.id)} disabled={cancellingRequestId === item.id} className="rounded-md border border-amber-300 bg-white px-2 py-1 text-[11px] font-semibold text-amber-800 disabled:opacity-60">{cancellingRequestId === item.id ? ui.cancelling : ui.cancel}</button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'dashboard' && (
          <section className="space-y-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-2xl font-black text-slate-900">📊 Creator Dashboard</h2>
                  <p className="text-xs text-slate-500">Instagram + YouTube style performance snapshot</p>
                </div>
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  {roleLabel(user?.role)} account
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[11px] font-semibold uppercase text-slate-500">Connections</p>
                  <p className="mt-1 text-2xl font-black text-slate-900">{dashboardStats.totalConnections}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[11px] font-semibold uppercase text-slate-500">Pending</p>
                  <p className="mt-1 text-2xl font-black text-slate-900">{dashboardStats.pendingRequests}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[11px] font-semibold uppercase text-slate-500">Videos</p>
                  <p className="mt-1 text-2xl font-black text-slate-900">{dashboardStats.totalVideos}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[11px] font-semibold uppercase text-slate-500">Posts</p>
                  <p className="mt-1 text-2xl font-black text-slate-900">{dashboardStats.totalPosts}</p>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                  <p className="text-[11px] font-semibold uppercase text-emerald-700">Engagement</p>
                  <p className="mt-1 text-2xl font-black text-emerald-800">{dashboardStats.totalEngagement}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <h3 className="text-lg font-black text-slate-900">🎯 Quick Actions</h3>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <button type="button" onClick={() => handleSidebarSelect('videos')} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700">Open Home</button>
                    <button type="button" onClick={() => handleSidebarSelect('shorts')} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700">View Shorts</button>
                    <button type="button" onClick={() => handleSidebarSelect('stories')} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700">Create Post</button>
                    <button type="button" onClick={() => handleSidebarSelect('chat')} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700">Open Chat</button>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <h3 className="text-lg font-black text-slate-900">🔥 Trending Creators</h3>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {smartDiscover.slice(0, 6).map((person) => (
                      <article key={`dash-${person.id}`} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                        <p className="font-semibold text-slate-900 line-clamp-1">{person.name || person.email}</p>
                        <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">{roleLabel(person.role)} • {person.location || ui.locationNotShared}</p>
                        <p className="mt-1 text-[11px] text-slate-600">⭐ {person.rating} • {person.followers} followers</p>
                        <div className="mt-2 flex gap-2">
                          <button type="button" onClick={() => sendRequest(person.id)} className="rounded-full bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white">Connect</button>
                          <button
                            type="button"
                            onClick={() => {
                              const chatId = getConnectionChatId(person);
                              if (chatId) setSelectedChatId(chatId);
                              handleSidebarSelect('chat');
                            }}
                            className="rounded-full border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700"
                          >
                            Chat
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="rounded-2xl border border-emerald-200 bg-gradient-to-b from-emerald-50 to-white p-4 shadow-sm">
                  <h3 className="text-base font-bold text-slate-900">Growth Tips</h3>
                  <ul className="mt-2 space-y-2 text-xs text-slate-700">
                    <li>• Daily 1 short video post karein.</li>
                    <li>• Comment ka reply 1 hour ke andar karein.</li>
                    <li>• Network tab se relevant users connect karein.</li>
                    <li>• Ask AI button se content quality improve karein.</li>
                  </ul>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <h3 className="text-base font-bold text-slate-900">Recent Posts</h3>
                  <div className="mt-3 space-y-2 max-h-64 overflow-auto">
                    {feedPosts.slice(0, 6).map((post) => (
                      <div key={`recent-${post.id}`} className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                        <p className="text-xs font-semibold text-slate-800 line-clamp-1">{post.text || 'Post update'}</p>
                        <p className="mt-1 text-[11px] text-slate-500">❤️ {post.likes || 0} • 💬 {post.comments || 0} • 🔗 {post.shares || 0}</p>
                      </div>
                    ))}
                    {feedPosts.length === 0 && <p className="text-xs text-slate-500">No posts yet.</p>}
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'videos' && (
          <section className="space-y-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-2xl font-black text-slate-900">🏠 Home Feed</h2>
                  <p className="text-xs text-slate-500">YouTube + Insta style agriculture content stream</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleSidebarSelect('shorts')}
                  className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
                >
                  Open Shorts
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xl font-black text-slate-900">🎬 Shorts</h3>
                <button type="button" onClick={() => setActiveTab('shorts')} className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
                  View all
                </button>
              </div>
              <div className="mt-3 flex gap-3 overflow-x-auto pb-2">
                {filteredVideoFeed.slice(0, 8).map((video, idx) => {
                  const stat = videoStats[video.id] || { likes: 0, comments: 0, shares: 0 };
                  return (
                    <article key={`short-${video.id}`} className="min-w-[180px] max-w-[180px] rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
                      <video src={video.src} className="h-56 w-full object-cover bg-black" muted playsInline preload="metadata" />
                      <div className="p-2">
                        <p className="text-xs font-bold text-slate-900 line-clamp-2">{video.caption}</p>
                        <p className="mt-1 text-[11px] text-slate-500">{120 + idx * 12}k views</p>
                        <button type="button" onClick={() => handleVideoAction(video.id, 'like')} className="mt-2 rounded-md bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700">❤️ {stat.likes || 'Like'}</button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-5 [grid-template-columns:repeat(auto-fill,minmax(250px,1fr))]">
              {filteredVideoFeed.length === 0 && (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">
                  No videos for current search/category.
                </div>
              )}

              {filteredVideoFeed.map((video, idx) => {
                const stat = videoStats[video.id] || { likes: 0, comments: 0, shares: 0, followed: false };
                return (
                  <article key={`grid-${video.id}`} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_4px_10px_rgba(0,0,0,0.08)] transition duration-300 hover:-translate-y-1">
                    <video src={video.src} className="h-[150px] w-full object-cover bg-black" muted playsInline preload="metadata" />
                    <div className="p-3">
                      <p className="text-base font-bold text-slate-900 line-clamp-2">{video.caption}</p>
                      <p className="mt-1 text-xs text-slate-500">{video.ownerName} • {(95 + idx * 9)}k views</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button type="button" onClick={() => handleVideoAction(video.id, 'like')} className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">👍 {stat.likes || 'Like'}</button>
                        <button type="button" onClick={() => handleVideoAction(video.id, 'comment')} className="rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700">💬 {stat.comments || 'Comment'}</button>
                        <button type="button" onClick={() => handleVideoAction(video.id, 'share')} className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700">🔗 {stat.shares || 'Share'}</button>
                        <button type="button" onClick={() => sendRequest(video.ownerId)} className="rounded-full bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white">➕ Connect</button>
                      </div>
                      <button type="button" onClick={() => askAiAboutVideo(video)} className="mt-3 w-full rounded-lg border border-violet-200 bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-700">
                        Ask AI about this video
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {activeTab === 'shorts' && (
          <section className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-2xl font-black text-slate-900">🎥 Shorts Feed</h2>
                  <p className="text-xs text-slate-500">Reels-like full-screen vertical experience</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleSidebarSelect('videos')}
                  className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
                >
                  Open Home
                </button>
              </div>
            </div>

            {filteredVideoFeed.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">
                No shorts found for selected filters.
              </div>
            ) : (
              <div className={isShortsImmersive ? 'fixed inset-0 z-50 bg-black' : 'space-y-3'}>
                {!isShortsImmersive && (
                <div className="rounded-2xl border border-slate-200 bg-white p-3">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                      style={{ width: `${((activeShortIndex + 1) / Math.max(filteredVideoFeed.length, 1)) * 100}%` }}
                    />
                  </div>
                  <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
                    {filteredVideoFeed.map((video, idx) => (
                      <button
                        key={`dot-${video.id}`}
                        type="button"
                        onClick={() => {
                          setActiveShortIndex(idx);
                          const container = shortsContainerRef.current;
                          const target = container?.querySelector(`[data-short-index="${idx}"]`);
                          target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                        className={`h-2.5 rounded-full transition-all ${idx === activeShortIndex ? 'w-8 bg-emerald-600' : 'w-2.5 bg-slate-300'}`}
                        aria-label={`Go to short ${idx + 1}`}
                      />
                    ))}
                  </div>
                </div>
                )}

                {isShortsImmersive && (
                  <div className="absolute left-3 right-3 top-3 z-20 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setIsShortsImmersive(false)}
                      className="rounded-full bg-black/60 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Exit fullscreen
                    </button>
                    <button
                      type="button"
                      onClick={() => setShortsMuted((prev) => !prev)}
                      className="rounded-full bg-black/60 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      {shortsMuted ? '🔇' : '🔊'}
                    </button>
                  </div>
                )}

                <div
                  ref={shortsContainerRef}
                  onScroll={handleShortsScroll}
                  className={isShortsImmersive
                    ? 'h-[100dvh] overflow-y-auto snap-y snap-mandatory bg-black'
                    : 'h-[calc(100dvh-340px)] overflow-y-auto snap-y snap-mandatory rounded-2xl border border-slate-200 bg-black p-2'}
                >
                {filteredVideoFeed.map((video, idx) => {
                  const stat = videoStats[video.id] || { likes: 0, comments: 0, shares: 0 };
                  return (
                    <article
                      key={`reel-${video.id}`}
                      data-short-index={idx}
                      onClick={() => handleShortCardTap(video.id, idx)}
                      className={`relative snap-start overflow-hidden ${
                        isShortsImmersive
                          ? 'h-[100dvh] min-h-[100dvh] border-0'
                          : 'mb-2 h-[calc(100dvh-360px)] min-h-[540px] rounded-xl border border-white/10'
                      }`}
                    >
                      <video
                        src={video.src}
                        data-short-video="1"
                        className="absolute inset-0 h-full w-full object-cover"
                        muted
                        loop
                        autoPlay={idx === activeShortIndex}
                        playsInline
                        preload="metadata"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

                      {shortLikeFlashIndex === idx && (
                        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                          <span className="animate-ping text-6xl">❤️</span>
                        </div>
                      )}

                      <div className="absolute bottom-4 left-4 right-16 text-white">
                        <p className="text-sm font-bold">{video.ownerName} • {video.ownerRole}</p>
                        <p className="mt-1 max-w-[92%] text-sm leading-5">{video.caption}</p>
                        <p className="mt-2 text-xs text-white/80">{140 + idx * 11}k views • #{activeCategory.toLowerCase().replace(' ', '') || 'all'}</p>
                      </div>

                      <div className="absolute bottom-4 right-3 flex flex-col gap-2">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            toggleShortFullscreen(idx);
                          }}
                          className="rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-slate-800"
                        >
                          {isShortsImmersive ? '🡼' : '⛶'}
                        </button>
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            setShortsMuted((prev) => !prev);
                          }}
                          className="rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-slate-800"
                        >
                          {shortsMuted ? '🔇' : '🔊'}
                        </button>
                        <button type="button" onClick={() => handleVideoAction(video.id, 'like')} className="rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-slate-800">👍 {stat.likes || 'Like'}</button>
                        <button type="button" onClick={() => handleVideoAction(video.id, 'comment')} className="rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-slate-800">💬 {stat.comments || 'Comment'}</button>
                        <button type="button" onClick={() => handleVideoAction(video.id, 'share')} className="rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-slate-800">🔗 {stat.shares || 'Share'}</button>
                        <button type="button" onClick={() => sendRequest(video.ownerId)} className="rounded-full bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white">➕ Connect</button>
                        <button type="button" onClick={() => askAiAboutVideo(video)} className="rounded-full bg-violet-600 px-2.5 py-1 text-xs font-semibold text-white">🤖 Ask AI</button>
                      </div>
                    </article>
                  );
                })}
                </div>
              </div>
            )}
          </section>
        )}

        {activeTab === 'stories' && (
          <section className="grid grid-cols-1 xl:grid-cols-[320px_minmax(0,1fr)] gap-5">
            <div className="space-y-5">
              <div className="rounded-2xl border border-emerald-200 bg-gradient-to-b from-emerald-50 to-white p-4 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xl font-black text-slate-900">📸 Stories</h2>
                  <button type="button" onClick={sendStoryBroadcast} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white">Post</button>
                </div>
                <div className="mt-3 flex gap-3 overflow-x-auto pb-2 xl:flex-col xl:overflow-visible">
                  <button type="button" onClick={sendStoryBroadcast} className="min-w-[92px] rounded-2xl border border-dashed border-emerald-300 bg-emerald-100 p-2 text-center">
                    <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600 text-white text-lg">+</span>
                    <p className="mt-1 text-[11px] font-semibold text-emerald-800">You +</p>
                  </button>
                  {stories.map((story) => (
                    <div key={story.id} className={`min-w-[92px] rounded-2xl border p-2 text-center ${story.seen ? 'border-slate-200 bg-white' : 'border-emerald-300 bg-emerald-50'}`}>
                      <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-slate-800 text-white text-xs font-bold">
                        {String(story.name).slice(0, 1).toUpperCase()}
                      </span>
                      <p className="mt-1 truncate text-[11px] font-semibold text-slate-700">{story.name}</p>
                      <p className="truncate text-[10px] text-slate-500">{story.role}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <h3 className="text-base font-bold text-slate-900">Create post</h3>
                <textarea
                  value={feedComposer}
                  onChange={(e) => setFeedComposer(e.target.value)}
                  rows={3}
                  placeholder="Share mandi rates, crop updates, or farming tips..."
                  className="mt-3 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <div className="mt-2 space-y-2">
                  <input value={feedImageUrl} onChange={(e) => setFeedImageUrl(e.target.value)} placeholder="Optional image URL" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
                  <input value={feedVideoUrl} onChange={(e) => setFeedVideoUrl(e.target.value)} placeholder="Optional video URL" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <button type="button" onClick={() => handleCreateFeedPost('post')} className="rounded-lg bg-emerald-600 px-2 py-2 text-[11px] font-semibold text-white">Post</button>
                  <button type="button" onClick={() => handleCreateFeedPost('video')} className="rounded-lg bg-blue-600 px-2 py-2 text-[11px] font-semibold text-white">Video</button>
                  <button type="button" onClick={sendStoryBroadcast} className="rounded-lg bg-violet-600 px-2 py-2 text-[11px] font-semibold text-white">Story</button>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              {feedPosts.map((post) => (
                <article key={post.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-slate-900">{post.author}</p>
                    <span className="text-xs text-slate-500">{post.role}</span>
                  </div>
                  <p className="mt-1 text-sm text-slate-700">{post.text}</p>
                  {post.mediaUrl && post.mediaType === 'image' && (
                    <img src={post.mediaUrl} alt="feed" className="mt-3 h-56 w-full rounded-xl object-cover" />
                  )}
                  {post.mediaUrl && post.mediaType === 'video' && (
                    <video src={post.mediaUrl} controls className="mt-3 h-64 w-full rounded-xl object-cover bg-black" />
                  )}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" onClick={() => handleFeedAction(post.id, 'like')} className="rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700">❤️ Like {post.likes ? `(${post.likes})` : ''}</button>
                    <button type="button" onClick={() => handleFeedAction(post.id, 'comment')} className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">💬 Comment {post.comments ? `(${post.comments})` : ''}</button>
                    <button type="button" onClick={() => handleFeedAction(post.id, 'share')} className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700">🔗 Share {post.shares ? `(${post.shares})` : ''}</button>
                  </div>
                  {Array.isArray(post.recent_comments) && post.recent_comments.length > 0 && (
                    <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-2 space-y-1">
                      {post.recent_comments.slice(0, 2).map((comment, idx) => (
                        <p key={`${post.id}-c-${idx}`} className="text-[11px] text-slate-600">
                          <span className="font-semibold text-slate-700">{comment.by || 'User'}:</span> {comment.text}
                        </p>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}

        {activeTab === 'chat' && (
          <section className="grid grid-cols-1 xl:grid-cols-3 gap-5">
            <div className="xl:col-span-2 rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-black text-slate-900">{ui.chatTitle}</h3>
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-2 py-1">{ui.chatBadge}</span>
              </div>

              <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                {connectedChatUsers.length === 0 && <p className="text-xs text-slate-500">{ui.noChatConnections}</p>}
                {connectedChatUsers.map((item) => {
                  const initials = String(item.name || item.email || ui.defaultUser).slice(0, 1).toUpperCase();
                  return (
                    <button key={`story-${item.chatId}`} type="button" onClick={() => setSelectedChatId(item.chatId)} className={`min-w-[72px] rounded-xl border px-2 py-2 text-center transition ${selectedChatId === item.chatId ? 'border-emerald-400 bg-emerald-50' : 'border-slate-200 bg-white hover:border-emerald-300'}`}>
                      <span className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">{initials}</span>
                      <p className="mt-1 truncate text-[11px] font-semibold text-slate-700">{item.name || ui.defaultUser}</p>
                    </button>
                  );
                })}
              </div>

              <div ref={chatListRef} className="mt-3 max-h-[420px] space-y-2 overflow-auto rounded-2xl border border-slate-200 bg-slate-50 p-3">
                {!activeChatUser && <p className="text-xs text-slate-500">{ui.selectUserToChat}</p>}
                {activeChatUser && activeChatMessages.length === 0 && <p className="text-xs text-slate-500">{ui.noMessagesYet}</p>}
                {activeChatMessages.map((msg) => {
                  const isMine = String(msg.senderId) === myChatIdentity;
                  return (
                    <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[90%] rounded-2xl px-3 py-2 text-xs ${isMine ? 'bg-emerald-600 text-white' : msg.isAi ? 'bg-violet-50 border border-violet-200 text-violet-900' : 'bg-white border border-slate-200 text-slate-700'}`}>
                        <p className="font-semibold text-[11px] mb-1">{msg.senderName}</p>
                        {msg.text && <p>{msg.text}</p>}
                        {msg.imageUrl && <img src={msg.imageUrl} alt="chat upload" className="mt-2 h-28 w-full rounded-lg object-cover" />}
                        {msg.videoUrl && <video src={msg.videoUrl} controls className="mt-2 h-32 w-full rounded-lg bg-black" />}
                        {msg.locationText && <p className="mt-2 text-[11px]">📍 {msg.locationText}</p>}
                        {msg.isAi && Array.isArray(msg.aiSuggestions) && msg.aiSuggestions.length > 0 && (
                          <div className="mt-2 space-y-1">
                            <p className="text-[11px] font-semibold">Relevant people to connect:</p>
                            <div className="flex flex-wrap gap-1.5">
                              {msg.aiSuggestions.map((person) => (
                                <button key={`${msg.id}-${person.id}`} type="button" onClick={() => sendRequest(person.id)} className="rounded-full bg-white/80 border border-violet-300 px-2 py-1 text-[10px] font-semibold text-violet-700">
                                  {person.name} • {person.role}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                        <p className={`mt-1 text-[10px] ${isMine ? 'text-emerald-100' : 'text-slate-400'}`}>{new Date(msg.sentAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={() => attachToChat('image')} className="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700">🖼 Send image</button>
                <button type="button" onClick={() => attachToChat('video')} className="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700">🎥 Send video</button>
                <button type="button" onClick={() => attachToChat('location')} className="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700">📍 Send location</button>
                <button type="button" onClick={askAiInChat} className="rounded-full bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white">🤖 Ask AI</button>
              </div>

              <div className="mt-3 flex gap-2">
                <input
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      sendDirectMessage();
                    }
                  }}
                  placeholder={activeChatUser ? `${ui.message} ${activeChatUser.name || activeChatUser.email}` : ui.messagePlaceholderSelect}
                  disabled={!activeChatUser}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
                />
                <button type="button" onClick={sendDirectMessage} disabled={!activeChatUser || (!chatText.trim() && !chatImageUrl && !chatVideoUrl && !chatLocation)} className="rounded-xl bg-emerald-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">{ui.send}</button>
              </div>
            </div>

            <div className="space-y-5">
              <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-sm">
                <h3 className="text-lg font-bold text-slate-900">{ui.connectedTitle}</h3>
                <div className="mt-3 space-y-2 max-h-56 overflow-auto pr-1">
                  {connections.length === 0 && <p className="text-sm text-slate-500">{ui.noConnected}</p>}
                  {connections.map((item) => {
                    const chatId = getConnectionChatId(item);
                    return (
                      <div key={item.request_id} className="rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-emerald-900">{item.name || item.email}</p>
                            <p className="text-xs text-emerald-700">{roleLabel(item.role)} • {item.email}</p>
                          </div>
                          <div className="flex gap-1.5">
                            <button type="button" onClick={() => setSelectedChatId(chatId)} className="rounded-lg border border-emerald-200 bg-white px-2 py-1 text-[11px] font-semibold text-emerald-700">{ui.message}</button>
                            <button type="button" onClick={() => handleRemoveConnection(item.request_id)} disabled={removingConnectionId === item.request_id} className="rounded-lg border border-rose-200 bg-white px-2 py-1 text-[11px] font-semibold text-rose-700 disabled:opacity-60">{removingConnectionId === item.request_id ? ui.removing : ui.remove}</button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-sm">
                <h3 className="text-lg font-bold text-slate-900">{ui.outgoingTitle}</h3>
                <div className="mt-3 space-y-2 max-h-52 overflow-auto pr-1">
                  {outgoing.length === 0 && <p className="text-sm text-slate-500">{ui.noOutgoing}</p>}
                  {outgoing.map((item) => (
                    <div key={item.id} className="rounded-xl border border-amber-100 bg-amber-50 px-3 py-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-amber-900">{item.target_name || item.target_email}</p>
                          <p className="text-xs text-amber-800">{roleLabel(item.target_role)} • {ui.pending}</p>
                        </div>
                        <button type="button" onClick={() => handleCancelOutgoing(item.id)} disabled={cancellingRequestId === item.id} className="rounded-md border border-amber-300 bg-white px-2 py-1 text-[11px] font-semibold text-amber-800 disabled:opacity-60">{cancellingRequestId === item.id ? ui.cancelling : ui.cancel}</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

          </div>
        </div>
      </div>
    </div>
  );
};

export default AccountNetwork;
