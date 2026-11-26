import axios from 'axios';

let universityData = [];

// Local overrides for universities not in the external database
const LOCAL_UNIVERSITIES = [
  { name: 'Chitkara University', domains: ['chitkara.edu.in'], country: 'India' },
];

export const loadUniversityData = async () => {
  try {
    const response = await axios.get('https://raw.githubusercontent.com/Hipo/university-domains-list/master/world_universities_and_domains.json');
    universityData = response.data;
    console.log(`Loaded ${universityData.length} universities for domain verification.`);
  } catch (error) {
    console.error('Failed to load university domains:', error.message);
  }
};

export const findUniversityByDomain = (domain) => {
  const cleanDomain = domain.toLowerCase().trim();

  // Check local overrides first
  for (const uni of LOCAL_UNIVERSITIES) {
    if (uni.domains.some(d => cleanDomain === d || cleanDomain.endsWith('.' + d))) {
      return uni;
    }
  }

  // Then check the external database
  if (!universityData || universityData.length === 0) {
    return null;
  }
  for (const uni of universityData) {
    if (uni.domains.some(d => cleanDomain === d || cleanDomain.endsWith('.' + d))) {
      return uni;
    }
  }
  return null;
};
