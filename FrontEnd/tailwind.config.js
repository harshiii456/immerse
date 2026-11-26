export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        immerse: ["Nunito", "sans-serif"],
      },
      colors: {
        immerse: {
          teal: "#39A4A6",
          mint: "#69B496",
          muted: "#80BB8B",
          dark: "#07485E",
          accent: "#FFAD1D",
        },
      },
      backgroundImage: {
        "immerse-gradient":
          "linear-gradient(90deg, #39A4A6, #69B496, #80BB8B, #FFAD1D)",
      },
    },
  },
  plugins: [],
}

