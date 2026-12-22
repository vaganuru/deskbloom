# Random codes that stand in for accounts. The server keeps only a digest of a code, so
# reading the database does not let anyone use it.
module SecretCode
  def self.generate
    SecureRandom.hex(16)
  end

  def self.digest(code)
    Digest::SHA256.hexdigest(code.to_s)
  end
end
