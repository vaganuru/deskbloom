# A company that offers team orchards. Whoever holds its private key can add teams and copy
# invite links, but never sees who joined or how teams compare.
class Company < ApplicationRecord
  has_many :teams, dependent: :destroy

  validates :name, presence: true, length: { maximum: 80 }

  # Returns the company and its private key. The key cannot be read again later.
  def self.create_with_key!(name)
    key = SecretCode.generate
    [ create!(name: name, key_digest: SecretCode.digest(key)), key ]
  end

  def self.find_by_key(key)
    find_by(key_digest: SecretCode.digest(key)) if key.present?
  end
end
