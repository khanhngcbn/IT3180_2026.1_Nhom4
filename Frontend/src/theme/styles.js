import { mode } from "@chakra-ui/theme-tools";
export const globalStyles = {
  colors: {
    brand: {
      100: "#E9E3FF",
      200: "#422AFB",
      300: "#422AFB",
      400: "#7551FF",
      500: "#422AFB",
      600: "#3311DB",
      700: "#02044A",
      800: "#190793",
      900: "#11047A",
    },
    brandScheme: {
      100: "#E9E3FF",
      200: "#7551FF",
      300: "#7551FF",
      400: "#7551FF",
      500: "#422AFB",
      600: "#3311DB",
      700: "#02044A",
      800: "#190793",
      900: "#02044A",
    },
    brandTabs: {
      100: "#E9E3FF",
      200: "#422AFB",
      300: "#422AFB",
      400: "#422AFB",
      500: "#422AFB",
      600: "#3311DB",
      700: "#02044A",
      800: "#190793",
      900: "#02044A",
    },
    secondaryGray: {
      100: "#E0E5F2",
      200: "#E1E9F8",
      300: "#F4F7FE",
      400: "#E9EDF7",
      500: "#8F9BBA",
      600: "#A3AED0",
      700: "#707EAE",
      800: "#707EAE",
      900: "#1B2559",
    },
    red: {
      100: "#FEEFEE",
      500: "#EE5D50",
      600: "#E31A1A",
    },
    blue: {
      50: "#EFF4FB",
      500: "#3965FF",
    },
    orange: {
      100: "#FFF6DA",
      500: "#FFB547",
    },
    green: {
      100: "#E6FAF5",
      500: "#01B574",
    },
    navy: {
      50: "#d0dcfb",
      100: "#aac0fe",
      200: "#a3b9f8",
      300: "#728fea",
      400: "#3652ba",
      500: "#1b3bbb",
      600: "#24388a",
      700: "#1B254B",
      800: "#111c44",
      900: "#0b1437",
    },
    gray: {
      100: "#FAFCFE",
    },
  },
  styles: {
    global: (props) => ({
      body: {
        overflowX: "hidden",
        bg: mode("secondaryGray.300", "navy.900")(props),
        fontFamily: "'Be Vietnam Pro', sans-serif",  // ✅ Đổi dòng này
        letterSpacing: "-0.5px",
      },
      input: {
        color: mode("gray.700", "white")(props),
      },
      'input[type="date"]': {
        colorScheme: mode("light", "dark")(props),
      },
      option: {
        bg: mode("white", "navy.800")(props),
        color: mode("gray.700", "white")(props),
      },
      ".react-calendar": {
        bg: mode("white", "navy.800")(props) + " !important",
        color: mode("gray.800", "white")(props) + " !important",
        borderColor: mode("gray.200", "whiteAlpha.200")(props) + " !important",
      },
      ".react-calendar__navigation button": {
        color: mode("gray.800", "white")(props),
      },
      // Chỉ nhãn tháng/năm đổi nền khi rê/focus; nút mũi tên giữ nền tím (nếu không, mũi tên trắng biến mất)
      ".react-calendar__navigation__label:enabled:hover, .react-calendar__navigation__label:enabled:focus": {
        bg: mode("gray.100", "navy.700")(props) + " !important",
      },
      ".react-calendar__tile": {
        color: mode("gray.800", "white")(props),
      },
      // Ô đang chọn giữ nền tím: nền xám ở đây cộng chữ trắng làm số ngày "biến mất" sau khi bấm
      ".react-calendar__tile:not(.react-calendar__tile--active):enabled:hover, .react-calendar__tile:not(.react-calendar__tile--active):enabled:focus": {
        bg: mode("gray.100", "navy.700")(props) + " !important",
      },
      ".react-calendar__month-view__days__day--neighboringMonth": {
        color: mode("gray.400", "gray.500")(props) + " !important",
      },
      html: {
        fontFamily: "'Be Vietnam Pro', sans-serif",  // ✅ Đổi dòng này
      },
    }),
  },
};
