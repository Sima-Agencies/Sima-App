export const prospectCities={
 Johannesburg:[-26.2041,28.0473],Pretoria:[-25.7479,28.2293],
 'Cape Town':[-33.9249,18.4241],Durban:[-29.8587,31.0218],
 Polokwane:[-23.9045,29.4689],Mbombela:[-25.4745,30.9703],
 Bloemfontein:[-29.0852,26.1596],Gqeberha:[-33.9608,25.6022]
} as const;
export const prospectTypes={
 shops:{label:'Shops & retailers',tag:'shop',value:'.+'},
 food:{label:'Restaurants & cafés',tag:'amenity',value:'restaurant|cafe|fast_food'},
 accommodation:{label:'Accommodation',tag:'tourism',value:'hotel|guest_house|hostel|motel'},
 health:{label:'Health practices',tag:'amenity',value:'clinic|doctors|dentist|pharmacy'},
 beauty:{label:'Salons & beauty',tag:'shop',value:'hairdresser|beauty|cosmetics'},
 services:{label:'Professional services',tag:'office',value:'.+'},
 education:{label:'Schools & training',tag:'amenity',value:'school|college|university|training'}
} as const;
