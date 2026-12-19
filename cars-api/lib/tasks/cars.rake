namespace :cars do
  desc "Top the cars table up to COUNT rows (default 5000) with generated listings"
  task bulk: :environment do
    target = ENV.fetch("COUNT", 5000).to_i
    models = {
      "Toyota" => %w[Corolla Camry RAV4 Hilux Yaris], "Nissan" => %w[Sunny Altima Patrol X-Trail Kicks],
      "Honda" => %w[Civic Accord CR-V Jazz Pilot], "Hyundai" => %w[Elantra Tucson i10 Sonata Creta],
      "Kia" => %w[Sportage Sorento Picanto Seltos Rio], "Mazda" => %w[Mazda\ 2 Mazda\ 3 CX-5 CX-30 CX-9]
    }
    bodies = %w[Sedan SUV Hatchback]
    locations = [ "Dubai", "Sharjah", "Abu Dhabi", "Ajman", "Ras Al Khaimah", "Fujairah" ]
    random = Random.new(14)
    now = Time.current
    start = Car.count

    rows = (start...target).map do |n|
      make = models.keys[n % models.size]
      year = 2012 + random.rand(13)
      {
        title: "#{year} #{make} #{models[make].sample(random: random)}",
        make: make,
        body: bodies.sample(random: random),
        km: random.rand(5..250) * 1000,
        price: random.rand(15..400) * 500,
        location: locations.sample(random: random),
        vin: format("BULK%013d", n),
        created_at: now,
        updated_at: now
      }
    end

    rows.each_slice(1000) { |slice| Car.insert_all(slice) }
    puts "cars: #{Car.count}"
  end
end
