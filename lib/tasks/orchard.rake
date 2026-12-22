namespace :orchard do
  desc "Add a company and print its private key, for example: bin/rails 'orchard:add_company[Example Ltd]'"
  task :add_company, [ :name ] => :environment do |_task, args|
    company, key = Company.create_with_key!(args[:name])
    puts "Added #{company.name}. Private key, shown only once: #{key}"
  end

  desc "Grow last week's trees and delete the weekly numbers. Schedule it every 15 minutes."
  task close_weeks: :environment do
    CloseOrchardWeeks.for_all
  end
end
