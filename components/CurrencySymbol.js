import React from 'react';
import { View, Image } from 'react-native';

const CurrencySymbol = ({ size = 20, color = '#FFFFFF', style }) => {
  // Original cropped image is 74x66. To match text height exactly,
  // we set height = size, and calculate width proportionally.
  const aspectRatio = 74 / 66;
  const calculatedWidth = size * aspectRatio;

  return (
    <View style={[{ width: calculatedWidth, height: size, justifyContent: 'center', alignItems: 'center' }, style]}>
      <Image 
        source={require('../assets/currency-symbol-custom.png')} 
        style={{ width: '100%', height: '100%', resizeMode: 'contain', tintColor: color }} 
      />
    </View>
  );
};

export default CurrencySymbol;
