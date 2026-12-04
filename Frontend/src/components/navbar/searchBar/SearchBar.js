import React, { useState, useMemo, useRef, useEffect } from "react";
import {
  Box,
  Flex,
  IconButton,
  Input,
  InputGroup,
  InputLeftElement,
  Text,
  useColorModeValue,
} from "@chakra-ui/react";
import { SearchIcon } from "@chakra-ui/icons";
import { useLocation, useNavigate } from "react-router-dom";
import { adminRoutes, userRoutes } from "routes";
import { useLanguage } from "contexts/LanguageContext";
import translations from "i18n/translations";

export function SearchBar(props) {
  const { variant, background, children, placeholder, borderRadius, ...rest } =
    props;
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  // Chakra Color Mode
  const searchIconColor = useColorModeValue("gray.700", "white");
  const inputBg = useColorModeValue("secondaryGray.300", "navy.900");
  const inputText = useColorModeValue("gray.700", "gray.100");
  const dropdownBg = useColorModeValue("white", "navy.800");
  const hoverBg = useColorModeValue("gray.100", "whiteAlpha.200");
  const textColor = useColorModeValue("secondaryGray.900", "white");
  const shadow = useColorModeValue(
    "14px 17px 40px 4px rgba(112, 144, 176, 0.18)",
    "14px 17px 40px 4px rgba(112, 144, 176, 0.06)"
  );

  const activeRoutes = useMemo(() => {
    if (location.pathname.startsWith("/admin")) return adminRoutes;
    if (location.pathname.startsWith("/user")) return userRoutes;
    return [...adminRoutes, ...userRoutes];
  }, [location.pathname]);

  const filteredRoutes = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return activeRoutes.filter((route) => {
      if (!route.path || !route.layout) return false;
      const viName = route.nameKey ? (translations.vi[route.nameKey] || "") : "";
      const enName = route.nameKey ? (translations.en[route.nameKey] || "") : (route.name || "");
      return (
        viName.toLowerCase().includes(q) ||
        enName.toLowerCase().includes(q) ||
        route.path.toLowerCase().includes(q)
      );
    });
  }, [query, activeRoutes]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelectRoute = (route) => {
    navigate(route.layout + route.path);
    setQuery("");
    setIsOpen(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && filteredRoutes.length > 0) {
      e.preventDefault();
      handleSelectRoute(filteredRoutes[0]);
    } else if (e.key === "Escape") {
      setIsOpen(false);
    }
  };

  return (
    <Box ref={containerRef} position="relative" w={{ base: "100%", md: "200px" }} {...rest}>
      <InputGroup w="100%">
        <InputLeftElement
          children={
            <IconButton
              aria-label="Search"
              bg="inherit"
              borderRadius="inherit"
              _hover={{ background: "none" }}
              _active={{
                bg: "inherit",
                transform: "none",
                borderColor: "transparent",
              }}
              _focus={{
                boxShadow: "none",
              }}
              onClick={() => {
                if (filteredRoutes.length > 0) {
                  handleSelectRoute(filteredRoutes[0]);
                }
              }}
              icon={<SearchIcon color={searchIconColor} w="15px" h="15px" />}
            />
          }
        />
        <Input
          variant="search"
          fontSize="sm"
          bg={background ? background : inputBg}
          color={inputText}
          fontWeight="500"
          _placeholder={{ color: "gray.400", fontSize: "14px" }}
          borderRadius={borderRadius ? borderRadius : "30px"}
          placeholder={placeholder ? placeholder : t("navbar.searchPlaceholder")}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => {
            if (query.trim()) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
        />
      </InputGroup>

      {isOpen && query.trim().length > 0 && (
        <Box
          position="absolute"
          top="calc(100% + 10px)"
          left="0"
          w={{ base: "100%", md: "260px" }}
          bg={dropdownBg}
          borderRadius="16px"
          boxShadow={shadow}
          p="8px"
          zIndex={1500}
          maxH="280px"
          overflowY="auto"
        >
          {filteredRoutes.length === 0 ? (
            <Text fontSize="sm" color="gray.500" px="12px" py="8px">
              {t("navbar.noSearchResults")}
            </Text>
          ) : (
            filteredRoutes.map((route) => (
              <Flex
                key={route.layout + route.path}
                align="center"
                px="12px"
                py="8px"
                borderRadius="10px"
                cursor="pointer"
                _hover={{ bg: hoverBg }}
                onClick={() => handleSelectRoute(route)}
              >
                {route.icon && (
                  <Box color={textColor} me="10px" display="flex" alignItems="center">
                    {route.icon}
                  </Box>
                )}
                <Text fontSize="sm" fontWeight="500" color={textColor} noOfLines={1}>
                  {route.nameKey ? t(route.nameKey) : route.name}
                </Text>
              </Flex>
            ))
          )}
        </Box>
      )}
    </Box>
  );
}
