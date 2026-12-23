// Chakra imports
import { Box, Button, Flex } from "@chakra-ui/react";
import PropTypes from "prop-types";
import React from "react";
import Footer from "components/footer/FooterAuth";
import FixedPlugin from "components/fixedPlugin/FixedPlugin";
import { VietnamFlag, UkFlag } from "components/icons/FlagIcons";
import { useLanguage } from "contexts/LanguageContext";

function AuthIllustration(props) {
  const { children, illustrationBackground } = props;
  const { language, setLanguage } = useLanguage();
  // Chakra color mode
  return (
    <Flex position='relative' h='max-content'>
      <Flex
        // Cao tối thiểu bằng màn hình và tự giãn theo nội dung, để tiêu đề không bị đẩy lên khỏi màn hình khi phóng to
        minH={{ lg: "100vh", xl: "97vh" }}
        sx={{ "& > :first-of-type": { flex: "1 0 auto", height: "auto" } }}
        w='100%'
        maxW={{ md: "66%", lg: "1313px" }}
        mx='auto'
        pt={{ sm: "50px", md: "0px" }}
        px={{ lg: "30px", xl: "0px" }}
        ps={{ xl: "70px" }}
        justifyContent='start'
        direction='column'>
        {children}
        <Box
          display={{ base: "none", md: "block" }}
          h='100%'
          minH='100vh'
          w={{ lg: "50vw", "2xl": "44vw" }}
          position='absolute'
          right='0px'>
          <Flex
            bg={`url(${illustrationBackground})`}
            justify='center'
            align='end'
            w='100%'
            h='100%'
            bgSize='cover'
            bgPosition='50%'
            position='absolute'
            borderBottomLeftRadius={{ lg: "120px", xl: "200px" }}></Flex>
        </Box>
        <Footer />
      </Flex>
      <Button
        h='60px'
        w='60px'
        zIndex='99'
        bg='linear-gradient(135deg, #868CFF 0%, #4318FF 100%)'
        position='fixed'
        variant='no-effects'
        right='35px'
        bottom='105px'
        border='1px solid'
        borderColor='#6A53FF'
        borderRadius='50px'
        onClick={() => setLanguage(language === 'vi' ? 'en' : 'vi')}
        display='flex'
        p='0px'
        alignItems='center'
        justifyContent='center'
        title={language === 'vi' ? 'Switch to English' : 'Chuyển sang Tiếng Việt'}
      >
        {language === 'vi' ? (
          <VietnamFlag h='20px' w='30px' />
        ) : (
          <UkFlag h='20px' w='30px' />
        )}
      </Button>
      <FixedPlugin />
    </Flex>
  );
}
// PROPS

AuthIllustration.propTypes = {
  illustrationBackground: PropTypes.string,
  image: PropTypes.any,
};

export default AuthIllustration;
