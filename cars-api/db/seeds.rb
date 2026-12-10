[
  { title: "2022 Honda CR-V", make: "Honda", body: "SUV", km: 34300, price: 87500, location: "Dubai", vin: "2HKRW2H50NH600001" },
  { title: "2020 Toyota Land Cruiser", make: "Toyota", body: "SUV", km: 56800, price: 39500, location: "Ras Al Khaimah", vin: "JTMHY7AJ4L4000002" },
  { title: "2017 Toyota Camry", make: "Toyota", body: "Sedan", km: 89700, price: 54000, location: "Abu Dhabi", vin: "4T1B11HK5HU000003" },
  { title: "2020 Honda Jazz", make: "Honda", body: "Hatchback", km: 100800, price: 152500, location: "Dubai", vin: "JHMGK5H50LX000004" },
  { title: "2023 Mazda Mazda 3", make: "Mazda", body: "Sedan", km: 28900, price: 105000, location: "Sharjah", vin: "3MZBPAAL5PM000005" },
  { title: "2015 Hyundai Elantra", make: "Hyundai", body: "Sedan", km: 224000, price: 185000, location: "Ajman", vin: "5NPDH4AE6FH000006" },
  { title: "2021 Mazda Mazda 2", make: "Mazda", body: "Hatchback", km: 50700, price: 87500, location: "Abu Dhabi", vin: "JM1DL2W58M0000007" },
  { title: "2018 Kia Sorento", make: "Kia", body: "SUV", km: 58000, price: 115000, location: "Dubai", vin: "5XYPG4A35JG000008" },
  { title: "2016 Kia Sportage", make: "Kia", body: "SUV", km: 76200, price: 197500, location: "Sharjah", vin: "KNDPB3AC5G7000009" },
  { title: "2023 Hyundai i10", make: "Hyundai", body: "Hatchback", km: 17900, price: 25500, location: "Dubai", vin: "MALA741CBPM000010" },
  { title: "2022 Nissan X-Trail", make: "Nissan", body: "SUV", km: 47600, price: 169000, location: "Sharjah", vin: "JN8AT3BB5NW000011" },
  { title: "2016 Nissan Patrol", make: "Nissan", body: "SUV", km: 121500, price: 43000, location: "Ras Al Khaimah", vin: "JN8AY2NY5G9000012" }
].each { |attributes| Car.find_or_initialize_by(title: attributes[:title]).update!(attributes) }
