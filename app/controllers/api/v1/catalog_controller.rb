module Api
  module V1
    class CatalogController < ApplicationController
      def show
        render json: { habits: HabitCatalog.as_json, stages: MinionGrowth.stages_json }
      end
    end
  end
end
