import { mode } from "@chakra-ui/theme-tools";

// Mọi menu thả xuống dùng chung kiểu với bảng Thông báo: nền trắng, bo tròn, đổ bóng nhẹ
export const menuStyles = {
  components: {
    Menu: {
      baseStyle: (props) => ({
        list: {
          bg: mode("white", "navy.800")(props),
          color: mode("secondaryGray.900", "white")(props),
          border: "none",
          borderRadius: "20px",
          p: "12px",
          boxShadow: mode(
            "14px 17px 40px 4px rgba(112, 144, 176, 0.28)",
            "14px 17px 40px 4px rgba(0, 0, 0, 0.35)"
          )(props),
        },
        item: {
          bg: "transparent",
          borderRadius: "8px",
          px: "14px",
          py: "8px",
          fontSize: "sm",
          _hover: { bg: mode("gray.50", "whiteAlpha.200")(props) },
          _focus: { bg: mode("gray.50", "whiteAlpha.200")(props) },
          _active: { bg: mode("gray.100", "whiteAlpha.300")(props) },
        },
      }),
    },
  },
};
