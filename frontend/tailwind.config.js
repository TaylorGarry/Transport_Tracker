export default {
    content: ["./index.html", "./src/**/*.{ts,tsx}"],
    theme: {
        extend: {
            fontFamily: {
                sans: ["Aptos", "Segoe UI", "sans-serif"],
            },
            colors: {
                ink: "#162028",
                steel: "#54616d",
                line: "#d8e0e7",
                mist: "#f3f6f8",
                cargo: "#0f6b5f",
                amberline: "#d68b1f",
                rail: "#23313f",
            },
            boxShadow: {
                panel: "0 18px 55px rgba(22, 32, 40, 0.12)",
            },
        },
    },
    plugins: [],
};
