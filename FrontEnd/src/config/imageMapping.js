// Image mapping configuration
// Maps event keywords to corresponding images in assets folder
import defaultBackgroundImg from "../assets/default_background.png";
import eightBallPoolImg from "../assets/8ball pool.png";
import clubbingImg from "../assets/Clubbing.png";
import concertImg from "../assets/Concert.png";
import danceImg from "../assets/Dance.png";
import exploreImg from "../assets/Explore.png";
import fooseballImg from "../assets/Fooseball.png";
import gameZoneImg from "../assets/Game Zone.png";
import gamesImg from "../assets/Games.png";
import goKartingImg from "../assets/Go Karting.png";
import grabCoffeeImg from "../assets/Grab a coffee.png";
import gymImg from "../assets/Gym.png";
import hackathonCodingImg from "../assets/HackathonCoding.png";
import kirtanKathaImg from "../assets/Kirtan_Katha.png";
import meetupImg from "../assets/Meetup.png";
import paintingImg from "../assets/Painting.png";
import photographyImg from "../assets/Photography.png";
import poetryBookReadingImg from "../assets/Poetry_ Book Reading.png";
import restaurantGrabBiteImg from "../assets/Restaurant_Grab a bite.png";
import speechSpeakerImg from "../assets/SpeechSpeaker.png";
import sportsImg from "../assets/Sports.png";
import studyImg from "../assets/Study.png";
import teamUpImg from "../assets/Team up.png";
import yogaMeditateImg from "../assets/Yoga_Meditate.png";
import cyclingImg from "../assets/cycling.png";
import chessImg from "../assets/chess.png";
import movieImg from "../assets/movie.png";
import travelImg from "../assets/travel.png";

// Keyword to image mapping
const imageMapping = {
  sports: {
    image: sportsImg,
    keywords: ["sports", "football", "cricket", "badminton", "basketball", "match", "tournament", "volleyball", "tennis", "athletics"],
  },
  eightBallPool: {
    image: eightBallPoolImg,
    keywords: ["8 ball", "8ball", "pool", "billiards", "snooker", "cue sport"],
  },
  clubbing: {
    image: clubbingImg,
    keywords: ["clubbing", "club", "nightlife", "dj", "party", "dance floor", "pub night"],
  },
  concert: {
    image: concertImg,
    keywords: ["concert", "gig", "live music", "band", "music night", "show", "performance"],
  },
  dance: {
    image: danceImg,
    keywords: ["dance", "bhangra", "hip hop", "choreography", "freestyle", "garba", "dance practice", "salsa", "zumba"],
  },
  explore: {
    image: exploreImg,
    keywords: ["explore", "outing", "discover", "campus walk", "city walk", "sightseeing", "wander", "roam", "walk"],
  },
  fooseball: {
    image: fooseballImg,
    keywords: ["foosball", "fooseball", "table football", "fussball", "game room"],
  },
  gameZone: {
    image: gameZoneImg,
    keywords: ["game zone", "arcade", "arcade night", "gaming zone", "fun zone", "indoor games"],
  },
  games: {
    image: gamesImg,
    keywords: ["games", "gaming", "video game", "playstation", "xbox", "console", "esports", "valorant", "fifa", "cod"],
  },
  goKarting: {
    image: goKartingImg,
    keywords: ["go karting", "karting", "racing", "race track", "motorsport", "speed"],
  },
  grabCoffee: {
    image: grabCoffeeImg,
    keywords: ["coffee", "cafe", "grab a coffee", "chai", "tea", "coffee date", "brew"],
  },
  gym: {
    image: gymImg,
    keywords: ["gym", "workout", "fitness", "training", "lifting", "exercise", "strength"],
  },
  hackathonCoding: {
    image: hackathonCodingImg,
    keywords: ["hackathon", "coding", "programming", "developer", "development", "code", "tech", "debugging", "software", "web dev"],
  },
  kirtanKatha: {
    image: kirtanKathaImg,
    keywords: ["kirtan", "katha", "satsang", "bhajan", "spiritual", "devotional", "religious"],
  },
  meetup: {
    image: meetupImg,
    keywords: ["meetup", "meet up", "networking", "hangout", "social", "community meet", "mixer", "icebreaker", "community"],
  },
  painting: {
    image: paintingImg,
    keywords: ["painting", "art", "canvas", "sketch", "drawing", "illustration", "watercolor", "portrait", "creative art", "art jam"],
  },
  photography: {
    image: photographyImg,
    keywords: ["photography", "photo walk", "camera", "photoshoot", "photo shoot", "street photography", "portrait photography", "videography", "film making", "editing"],
  },
  poetryBookReading: {
    image: poetryBookReadingImg,
    keywords: ["poetry", "book reading", "open mic", "shayari", "literature", "reading club", "spoken word", "book club", "reading"],
  },
  restaurantGrabBite: {
    image: restaurantGrabBiteImg,
    keywords: ["restaurant", "grab a bite", "food", "dinner", "lunch", "brunch", "eat out", "snacks", "meal"],
  },
  speechSpeaker: {
    image: speechSpeakerImg,
    keywords: ["speech", "speaker", "seminar", "talk", "public speaking", "panel", "guest lecture", "workshop", "presentation", "conference"],
  },
  study: {
    image: studyImg,
    keywords: ["study", "study session", "group study", "revision", "exam prep", "library", "assignment", "coding", "problem solving", "prep"],
  },
  teamUp: {
    image: teamUpImg,
    keywords: ["team up", "teamup", "collab", "collaboration", "project team", "hackathon team", "partner up", "hackathon", "build"],
  },
  yogaMeditate: {
    image: yogaMeditateImg,
    keywords: ["yoga", "meditate", "meditation", "mindfulness", "pranayama", "wellness", "stretching"],
  },
  cycling: { image: cyclingImg, keywords: ["cycling", "bike", "bicycle", "ride", "cycle"] },
  chess: { image: chessImg, keywords: ["chess", "board game", "game", "puzzle", "strategy"] },
  movie: { image: movieImg, keywords: ["movie", "film", "cinema", "watch", "screening", "netflix", "netflix and chill"] },
  travel: { image: travelImg, keywords: ["travel", "trip", "tour", "adventure", "hiking", "trek", "vacation"] },
  default: { image: defaultBackgroundImg, keywords: [] }
};

const TAG_MATCH_SCORE = 3;
const TITLE_MATCH_SCORE = 1;

const normalizeTerm = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/#/g, " ")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const keywordMatchesText = (keyword, text) => {
  const normalizedKeyword = normalizeTerm(keyword);
  if (!normalizedKeyword || !text) return false;

  const escapedKeyword = normalizedKeyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`\\b${escapedKeyword}\\b`, "i");
  return regex.test(text);
};

/**
 * Get image for event based on title/name and tags
 * @param {string} eventName - The name of the event
 * @param {array} activityTags - Array of tags associated with the event
 * @returns {string} - Image path to use as background
 */
export const getEventImage = (eventName, activityTags = []) => {
  if (!eventName && (!activityTags || activityTags.length === 0)) return imageMapping.default.image;

  const normalizedName = normalizeTerm(eventName);
  const normalizedTags = (activityTags || [])
    .map((tag) => normalizeTerm(tag))
    .filter(Boolean);

  let bestMatch = imageMapping.default;
  let bestScore = 0;

  for (const [key, value] of Object.entries(imageMapping)) {
    if (key === "default") continue;

    let score = 0;

    value.keywords.forEach((keyword) => {
      if (keywordMatchesText(keyword, normalizedName)) {
        score += TITLE_MATCH_SCORE;
      }

      normalizedTags.forEach((tag) => {
        if (keywordMatchesText(keyword, tag)) {
          score += TAG_MATCH_SCORE;
        }
      });
    });

    if (score > bestScore) {
      bestScore = score;
      bestMatch = value;
    }
  }

  return bestScore > 0 ? bestMatch.image : imageMapping.default.image;
};

/**
 * Get all available images with their keywords
 * @returns {object} - Complete mapping object
 */
export const getImageMapping = () => imageMapping;

/**
 * Add or update a custom image mapping
 * @param {string} key - Unique key for the mapping
 * @param {string} imagePath - Path to the image
 * @param {array} keywords - Array of keywords to match
 */
export const addCustomMapping = (key, imagePath, keywords) => {
  imageMapping[key] = {
    image: imagePath,
    keywords: keywords.map(k => k.toLowerCase())
  };
};

export default imageMapping;
